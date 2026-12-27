const db = require('../config/database');

function slugify(text) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-') // Replace spaces with -
    .replace(/[^\w\-]+/g, '') // Remove all non-word chars
    .replace(/\-\-+/g, '-') // Replace multiple - with single -
    .replace(/^-+/, '') // Trim - from start of text
    .replace(/-+$/, ''); // Trim - from end of text
}

// ----------------------------------------------------
// PUBLIC CONTROLLERS
// ----------------------------------------------------

// GET /api/blogs
async function getPublishedBlogs(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 9));
    const offset = (page - 1) * limit;
    const categorySlug = req.query.category;
    const tagSlug = req.query.tag;
    const search = req.query.search ? req.query.search.trim() : null;

    let queryText = `
      SELECT 
        b.id, b.title, b.slug, b.excerpt, b.featured_image, b.author_name,
        b.status, b.is_pinned, b.view_count, b.published_at, b.created_at,
        c.name AS category_name, c.slug AS category_slug,
        (SELECT COUNT(*) FROM comments cm WHERE cm.blog_id = b.id AND cm.status = 'approved') AS comment_count
      FROM blogs b
      LEFT JOIN categories c ON b.category_id = c.id
    `;

    const whereClauses = ["b.status = 'published'"];
    const params = [];
    let paramIndex = 1;

    if (categorySlug) {
      whereClauses.push(`c.slug = $${paramIndex}`);
      params.push(categorySlug);
      paramIndex++;
    }

    if (tagSlug) {
      whereClauses.push(`
        EXISTS (
          SELECT 1 FROM blog_tags bt
          JOIN tags t ON bt.tag_id = t.id
          WHERE bt.blog_id = b.id AND t.slug = $${paramIndex}
        )
      `);
      params.push(tagSlug);
      paramIndex++;
    }

    if (search) {
      whereClauses.push(`(b.title ILIKE $${paramIndex} OR b.excerpt ILIKE $${paramIndex})`);
      params.push(`%${search}%`);
      paramIndex++;
    }

    queryText += ' WHERE ' + whereClauses.join(' AND ');
    queryText += ` ORDER BY b.is_pinned DESC, b.published_at DESC NULLS LAST, b.created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limit, offset);

    const blogsResult = await db.query(queryText, params);

    // Count total for pagination
    let countQuery = `
      SELECT COUNT(*) AS total
      FROM blogs b
      LEFT JOIN categories c ON b.category_id = c.id
      WHERE ${whereClauses.join(' AND ')}
    `;
    // params without limit and offset
    const countParams = params.slice(0, paramIndex - 1);
    const countResult = await db.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].total, 10);
    const totalPages = Math.ceil(total / limit);

    res.json({
      success: true,
      data: blogsResult.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/blogs/slug/:slug
async function getBlogBySlug(req, res, next) {
  try {
    const { slug } = req.params;

    const result = await db.query(
      `SELECT 
        b.id, b.title, b.slug, b.excerpt, b.content, b.featured_image,
        b.author_name, b.status, b.view_count, b.seo_title, b.seo_description,
        b.published_at, b.created_at, b.updated_at,
        c.id AS category_id, c.name AS category_name, c.slug AS category_slug,
        (SELECT COUNT(*) FROM comments cm WHERE cm.blog_id = b.id AND cm.status = 'approved') AS comment_count
       FROM blogs b
       LEFT JOIN categories c ON b.category_id = c.id
       WHERE b.slug = $1 AND b.status = 'published'`,
      [slug]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Article not found or not currently published.'
      });
    }

    const blog = result.rows[0];

    // Fetch tags
    const tagsResult = await db.query(
      `SELECT t.id, t.name, t.slug 
       FROM tags t
       JOIN blog_tags bt ON t.id = bt.tag_id
       WHERE bt.blog_id = $1`,
      [blog.id]
    );
    blog.tags = tagsResult.rows;

    // Fetch related blogs (same category or latest)
    const relatedResult = await db.query(
      `SELECT b.id, b.title, b.slug, b.excerpt, b.featured_image, b.published_at,
              c.name AS category_name, c.slug AS category_slug,
              (SELECT COUNT(*) FROM comments cm WHERE cm.blog_id = b.id AND cm.status = 'approved') AS comment_count,
              b.view_count
       FROM blogs b
       LEFT JOIN categories c ON b.category_id = c.id
       WHERE b.status = 'published' AND b.id != $1
       ORDER BY (b.category_id = $2) DESC, b.published_at DESC
       LIMIT 3`,
      [blog.id, blog.category_id || 0]
    );
    blog.related = relatedResult.rows;

    res.json({
      success: true,
      data: blog
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/categories
async function getCategories(req, res, next) {
  try {
    const result = await db.query(`
      SELECT c.id, c.name, c.slug, c.description,
             COUNT(b.id) AS blog_count
      FROM categories c
      LEFT JOIN blogs b ON b.category_id = c.id AND b.status = 'published'
      GROUP BY c.id, c.name, c.slug, c.description
      ORDER BY c.name ASC
    `);
    res.json({
      success: true,
      data: result.rows
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/blogs/admin/categories
async function createCategory(req, res, next) {
  try {
    const name = String(req.body.name || '').trim();
    const description = String(req.body.description || '').trim();

    if (!name || name.length > 100) {
      return res.status(400).json({ success: false, message: 'Category name must be between 1 and 100 characters.' });
    }

    const slug = slugify(name);
    if (!slug) {
      return res.status(400).json({ success: false, message: 'Category name must contain letters or numbers.' });
    }

    const existing = await db.query('SELECT id FROM categories WHERE slug = $1', [slug]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ success: false, message: 'A category with this name already exists.' });
    }

    const result = await db.query(
      'INSERT INTO categories (name, slug, description) VALUES ($1, $2, $3) RETURNING id',
      [name, slug, description || null]
    );

    res.status(201).json({
      success: true,
      data: { id: result.rows[0]?.id || result.lastInsertRowid, name, slug, description }
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/tags
async function getTags(req, res, next) {
  try {
    const result = await db.query(`
      SELECT t.id, t.name, t.slug, COUNT(bt.blog_id) AS blog_count
      FROM tags t
      LEFT JOIN blog_tags bt ON t.id = bt.tag_id
      GROUP BY t.id, t.name, t.slug
      ORDER BY t.name ASC
    `);
    res.json({
      success: true,
      data: result.rows
    });
  } catch (err) {
    next(err);
  }
}

// ----------------------------------------------------
// ADMIN CONTROLLERS
// ----------------------------------------------------

// GET /api/admin/blogs
async function getAdminBlogs(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const offset = (page - 1) * limit;
    const status = req.query.status;
    const search = req.query.search ? req.query.search.trim() : null;

    let queryText = `
      SELECT 
        b.id, b.title, b.slug, b.status, b.is_pinned, b.author_name, b.view_count,
        b.published_at, b.created_at, b.updated_at,
        c.name AS category_name,
        (SELECT COUNT(*) FROM comments cm WHERE cm.blog_id = b.id) AS total_comments,
        (SELECT COUNT(*) FROM comments cm WHERE cm.blog_id = b.id AND cm.status = 'pending') AS pending_comments
      FROM blogs b
      LEFT JOIN categories c ON b.category_id = c.id
    `;

    const whereClauses = [];
    const params = [];
    let paramIndex = 1;

    if (status && ['published', 'draft', 'unpublished'].includes(status)) {
      whereClauses.push(`b.status = $${paramIndex}`);
      params.push(status);
      paramIndex++;
    }

    if (search) {
      whereClauses.push(`(b.title ILIKE $${paramIndex} OR b.slug ILIKE $${paramIndex} OR b.author_name ILIKE $${paramIndex})`);
      params.push(`%${search}%`);
      paramIndex++;
    }

    if (whereClauses.length > 0) {
      queryText += ' WHERE ' + whereClauses.join(' AND ');
    }

    queryText += ` ORDER BY b.created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limit, offset);

    const blogsResult = await db.query(queryText, params);

    let countQuery = 'SELECT COUNT(*) AS total FROM blogs b';
    if (whereClauses.length > 0) {
      countQuery += ' WHERE ' + whereClauses.join(' AND ');
    }
    const countResult = await db.query(countQuery, params.slice(0, paramIndex - 1));
    const total = parseInt(countResult.rows[0].total, 10);

    res.json({
      success: true,
      data: blogsResult.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/admin/blogs/:id
async function getAdminBlogById(req, res, next) {
  try {
    const { id } = req.params;
    const result = await db.query('SELECT * FROM blogs WHERE id = $1', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Article not found' });
    }
    const blog = result.rows[0];

    const tagsResult = await db.query(
      'SELECT tag_id FROM blog_tags WHERE blog_id = $1',
      [id]
    );
    blog.tag_ids = tagsResult.rows.map(r => r.tag_id);

    res.json({ success: true, data: blog });
  } catch (err) {
    next(err);
  }
}

// POST /api/admin/blogs
async function createBlog(req, res, next) {
  try {
    const {
      title,
      slug,
      excerpt,
      content,
      featured_image,
      category_id,
      tag_ids,
      author_name,
      status,
      seo_title,
      seo_description
    } = req.body;

    if (!title || !content) {
      return res.status(400).json({
        success: false,
        message: 'Title and content are required.'
      });
    }

    let finalSlug = slugify(slug || title);
    if (!finalSlug) {
      return res.status(400).json({
        success: false,
        message: 'The title or URL slug must contain letters or numbers.'
      });
    }
    // Check slug uniqueness
    const slugCheck = await db.query('SELECT id FROM blogs WHERE slug = $1', [finalSlug]);
    if (slugCheck.rows.length > 0) {
      finalSlug = `${finalSlug}-${Date.now().toString().slice(-4)}`;
    }

    const blogStatus = ['published', 'draft', 'unpublished'].includes(status) ? status : 'draft';
    const publishedAt = blogStatus === 'published' ? new Date() : null;

    const insertResult = await db.query(
      `INSERT INTO blogs (
        title, slug, excerpt, content, featured_image,
        category_id, author_name, status, seo_title,
        seo_description, published_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING id`,
      [
        title.trim(),
        finalSlug,
        excerpt || '',
        content,
        featured_image || null,
        category_id ? parseInt(category_id, 10) : null,
        author_name || 'Ghanashyam Budhathoki',
        blogStatus,
        seo_title || title,
        seo_description || excerpt || '',
        publishedAt
      ]
    );

    const blogId = insertResult.rows[0]?.id || insertResult.lastInsertRowid;

    // Attach tags
    if (Array.isArray(tag_ids) && tag_ids.length > 0) {
      for (const tId of tag_ids) {
        await db.query('INSERT INTO blog_tags (blog_id, tag_id) VALUES ($1, $2)', [blogId, tId]);
      }
    }

    res.status(201).json({
      success: true,
      message: 'Article created successfully',
      blog_id: blogId,
      slug: finalSlug
    });
  } catch (err) {
    next(err);
  }
}

// PUT /api/admin/blogs/:id
async function updateBlog(req, res, next) {
  try {
    const { id } = req.params;
    const {
      title,
      slug,
      excerpt,
      content,
      featured_image,
      category_id,
      tag_ids,
      author_name,
      status,
      seo_title,
      seo_description
    } = req.body;

    const existing = await db.query('SELECT * FROM blogs WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Article not found' });
    }
    const current = existing.rows[0];

    let finalSlug = slug ? slugify(slug) : current.slug;
    if (finalSlug !== current.slug) {
      const slugCheck = await db.query('SELECT id FROM blogs WHERE slug = $1 AND id != $2', [finalSlug, id]);
      if (slugCheck.rows.length > 0) {
        finalSlug = `${finalSlug}-${Date.now().toString().slice(-4)}`;
      }
    }

    const blogStatus = ['published', 'draft', 'unpublished'].includes(status) ? status : current.status;
    let publishedAt = current.published_at;
    if (blogStatus === 'published' && !current.published_at) {
      publishedAt = new Date();
    }

    await db.query(
      `UPDATE blogs SET
        title = $1,
        slug = $2,
        excerpt = $3,
        content = $4,
        featured_image = $5,
        category_id = $6,
        author_name = $7,
        status = $8,
        seo_title = $9,
        seo_description = $10,
        published_at = $11,
        updated_at = NOW()
       WHERE id = $12`,
      [
        title ? title.trim() : current.title,
        finalSlug,
        excerpt !== undefined ? excerpt : current.excerpt,
        content || current.content,
        featured_image !== undefined ? featured_image : current.featured_image,
        category_id ? parseInt(category_id, 10) : null,
        author_name || current.author_name,
        blogStatus,
        seo_title || current.seo_title,
        seo_description || current.seo_description,
        publishedAt,
        id
      ]
    );

    // Sync tags
    if (Array.isArray(tag_ids)) {
      await db.query('DELETE FROM blog_tags WHERE blog_id = $1', [id]);
      for (const tId of tag_ids) {
        await db.query('INSERT INTO blog_tags (blog_id, tag_id) VALUES ($1, $2)', [id, tId]);
      }
    }

    res.json({
      success: true,
      message: 'Article updated successfully',
      slug: finalSlug
    });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/admin/blogs/:id
async function deleteBlog(req, res, next) {
  try {
    const { id } = req.params;
    const result = await db.query('DELETE FROM blogs WHERE id = $1', [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Article not found' });
    }
    res.json({
      success: true,
      message: 'Article deleted successfully'
    });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/admin/blogs/:id/status
async function changeBlogStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['published', 'draft', 'unpublished'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    const currentResult = await db.query('SELECT published_at FROM blogs WHERE id = $1', [id]);
    if (currentResult.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Article not found' });
    }

    let publishedAt = currentResult.rows[0].published_at;
    if (status === 'published' && !publishedAt) {
      publishedAt = new Date();
    }

    await db.query('UPDATE blogs SET status = $1, published_at = $2, updated_at = NOW() WHERE id = $3', [
      status,
      publishedAt,
      id
    ]);

    res.json({
      success: true,
      message: `Article status changed to ${status}`
    });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/admin/blogs/:id/pin
async function setBlogPinned(req, res, next) {
  try {
    const { id } = req.params;
    const { is_pinned: isPinned } = req.body;

    if (typeof isPinned !== 'boolean') {
      return res.status(400).json({ success: false, message: 'is_pinned must be a boolean.' });
    }

    const result = await db.query(
      'UPDATE blogs SET is_pinned = $1, updated_at = NOW() WHERE id = $2',
      [isPinned, id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Article not found.' });
    }

    res.json({
      success: true,
      message: isPinned ? 'Article pinned.' : 'Article unpinned.',
      data: { is_pinned: isPinned }
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getPublishedBlogs,
  getBlogBySlug,
  getCategories,
  createCategory,
  getTags,
  getAdminBlogs,
  getAdminBlogById,
  createBlog,
  updateBlog,
  deleteBlog,
  changeBlogStatus,
  setBlogPinned
};
