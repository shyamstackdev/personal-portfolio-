const validator = require('validator');
const db = require('../config/database');
const { findBlogByIdentifier } = require('./blogLookup');

// ----------------------------------------------------
// PUBLIC COMMENT CONTROLLERS
// ----------------------------------------------------

// GET /api/blogs/:id/comments (Public approved comments only)
async function getBlogComments(req, res, next) {
  try {
    const { id } = req.params;
    const blog = await findBlogByIdentifier(id);
    if (!blog) {
      return res.status(404).json({ success: false, message: 'Article not found' });
    }

    // Security: NEVER SELECT author_email for public responses!
    const result = await db.query(
      `SELECT id, author_name, comment_text, created_at
       FROM comments
       WHERE blog_id = $1 AND status = 'approved'
       ORDER BY created_at DESC`,
      [blog.id]
    );

    res.json({
      success: true,
      data: result.rows,
      count: result.rows.length
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/blogs/:id/comments (Public submission)
async function submitComment(req, res, next) {
  try {
    const { id } = req.params;
    const { author_name, author_email, comment_text } = req.body;

    // Validation
    if (!author_name || !author_email || !comment_text) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and comment are all required.'
      });
    }

    if (!validator.isEmail(author_email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.'
      });
    }

    const trimmedName = author_name.trim();
    const trimmedComment = comment_text.trim();

    if (trimmedName.length < 2 || trimmedName.length > 80) {
      return res.status(400).json({
        success: false,
        message: 'Name must be between 2 and 80 characters.'
      });
    }

    if (trimmedComment.length < 3 || trimmedComment.length > 2000) {
      return res.status(400).json({
        success: false,
        message: 'Comment must be between 3 and 2000 characters.'
      });
    }

    // Verify blog exists
    const blog = await findBlogByIdentifier(id);
    if (!blog) {
      return res.status(404).json({ success: false, message: 'Article not found' });
    }
    if (blog.status !== 'published') {
      return res.status(400).json({ success: false, message: 'Comments can only be submitted for published articles.' });
    }

    // Default status: 'pending' (NEVER immediately public)
    const insertResult = await db.query(
      `INSERT INTO comments (blog_id, author_name, author_email, comment_text, status)
       VALUES ($1, $2, $3, $4, 'pending') RETURNING id`,
      [blog.id, trimmedName, author_email.toLowerCase().trim(), trimmedComment]
    );

    res.status(201).json({
      success: true,
      message: 'Thank you! Your comment has been submitted for moderation and will be published once approved.',
      comment_id: insertResult.rows[0]?.id || insertResult.lastInsertRowid
    });
  } catch (err) {
    next(err);
  }
}

// ----------------------------------------------------
// ADMIN COMMENT CONTROLLERS
// ----------------------------------------------------

// GET /api/admin/comments
async function getAdminComments(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 15));
    const offset = (page - 1) * limit;
    const status = req.query.status;
    const blogId = req.query.blog_id;
    const search = req.query.search ? req.query.search.trim() : null;

    let queryText = `
      SELECT 
        c.id, c.blog_id, c.author_name, c.author_email, c.comment_text, c.admin_reply, c.status, c.created_at,
        b.title AS blog_title, b.slug AS blog_slug
      FROM comments c
      LEFT JOIN blogs b ON c.blog_id = b.id
    `;

    const whereClauses = [];
    const params = [];
    let paramIndex = 1;

    if (status && ['pending', 'approved', 'rejected', 'spam'].includes(status)) {
      whereClauses.push(`c.status = $${paramIndex}`);
      params.push(status);
      paramIndex++;
    }

    if (blogId) {
      whereClauses.push(`c.blog_id = $${paramIndex}`);
      params.push(parseInt(blogId, 10));
      paramIndex++;
    }

    if (search) {
      whereClauses.push(`(c.author_name ILIKE $${paramIndex} OR c.author_email ILIKE $${paramIndex} OR c.comment_text ILIKE $${paramIndex} OR b.title ILIKE $${paramIndex})`);
      params.push(`%${search}%`);
      paramIndex++;
    }

    if (whereClauses.length > 0) {
      queryText += ' WHERE ' + whereClauses.join(' AND ');
    }

    queryText += ` ORDER BY c.created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limit, offset);

    const commentsResult = await db.query(queryText, params);

    // Get total count for pagination
    let countQuery = `
      SELECT COUNT(*) AS total
      FROM comments c
      LEFT JOIN blogs b ON c.blog_id = b.id
    `;
    if (whereClauses.length > 0) {
      countQuery += ' WHERE ' + whereClauses.join(' AND ');
    }
    const countResult = await db.query(countQuery, params.slice(0, paramIndex - 1));
    const total = parseInt(countResult.rows[0].total, 10);

    // Status counts for tabs
    const statusStats = await db.query(`
      SELECT 
        COUNT(*) AS total,
        COUNT(CASE WHEN status = 'pending' THEN 1 END) AS pending,
        COUNT(CASE WHEN status = 'approved' THEN 1 END) AS approved,
        COUNT(CASE WHEN status = 'rejected' THEN 1 END) AS rejected,
        COUNT(CASE WHEN status = 'spam' THEN 1 END) AS spam
      FROM comments
    `);

    res.json({
      success: true,
      data: commentsResult.rows,
      counts: statusStats.rows[0],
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

// PATCH /api/admin/comments/:id/status
async function updateCommentStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['pending', 'approved', 'rejected', 'spam'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid comment status.' });
    }

    const result = await db.query(
      'UPDATE comments SET status = $1 WHERE id = $2 RETURNING id',
      [status, id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Comment not found.' });
    }

    res.json({
      success: true,
      message: `Comment status updated to ${status}.`
    });
  } catch (err) {
    next(err);
  }
}

// PUT /api/admin/comments/:id/reply
async function updateCommentReply(req, res, next) {
  try {
    const commentId = Number(req.params.id);
    const { reply } = req.body;
    if (!Number.isSafeInteger(commentId) || commentId < 1) {
      return res.status(400).json({ success: false, message: 'Invalid comment ID.' });
    }
    if (typeof reply !== 'string' || reply.trim().length > 2000) {
      return res.status(400).json({ success: false, message: 'Admin replies must be text up to 2000 characters.' });
    }

    const result = await db.query(
      'UPDATE comments SET admin_reply = $1 WHERE id = $2 RETURNING id',
      [reply.trim(), commentId]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Comment not found.' });
    }
    res.json({
      success: true,
      message: reply.trim() ? 'Admin reply saved.' : 'Admin reply removed.'
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/admin/comments/bulk-status
async function bulkUpdateStatus(req, res, next) {
  try {
    const { ids, status } = req.body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ success: false, message: 'Please provide an array of comment IDs.' });
    }

    if (!['pending', 'approved', 'rejected', 'spam'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid comment status.' });
    }

    for (const id of ids) {
      await db.query('UPDATE comments SET status = $1 WHERE id = $2', [status, id]);
    }

    res.json({
      success: true,
      message: `Successfully updated ${ids.length} comments to ${status}.`
    });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/admin/comments/:id
async function deleteComment(req, res, next) {
  try {
    const { id } = req.params;
    const result = await db.query('DELETE FROM comments WHERE id = $1', [id]);

    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Comment not found.' });
    }

    res.json({
      success: true,
      message: 'Comment deleted successfully.'
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/admin/comments/bulk-delete
async function bulkDeleteComments(req, res, next) {
  try {
    const { ids } = req.body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ success: false, message: 'Please provide an array of comment IDs.' });
    }

    for (const id of ids) {
      await db.query('DELETE FROM comments WHERE id = $1', [id]);
    }

    res.json({
      success: true,
      message: `Successfully deleted ${ids.length} comments.`
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getBlogComments,
  submitComment,
  getAdminComments,
  updateCommentStatus,
  updateCommentReply,
  bulkUpdateStatus,
  deleteComment,
  bulkDeleteComments
};
