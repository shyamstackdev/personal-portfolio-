const db = require('../config/database');

// GET /api/legal/:slug (Public)
async function getLegalPage(req, res, next) {
  try {
    const slug = req.params.slug;
    if (!slug) {
      return res.status(400).json({ success: false, message: 'Slug parameter is required.' });
    }

    const result = await db.query(
      `SELECT slug, title, summary, content, meta_title, meta_description, updated_at
       FROM legal_pages
       WHERE slug = $1 LIMIT 1`,
      [slug]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Legal page not found.' });
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/admin/legal (Admin)
async function listLegalPages(req, res, next) {
  try {
    const result = await db.query(
      `SELECT id, slug, title, summary, meta_title, meta_description, last_updated_by, created_at, updated_at
       FROM legal_pages
       ORDER BY id ASC`
    );

    res.json({
      success: true,
      data: result.rows
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/admin/legal/:slug (Admin)
async function getLegalPageAdmin(req, res, next) {
  try {
    const slug = req.params.slug;
    const result = await db.query(
      'SELECT * FROM legal_pages WHERE slug = $1 LIMIT 1',
      [slug]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Legal page not found.' });
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (err) {
    next(err);
  }
}

// PUT /api/admin/legal/:slug (Admin)
async function updateLegalPage(req, res, next) {
  try {
    const slug = req.params.slug;
    const { title, summary, content, meta_title, meta_description } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, message: 'Page title is required.' });
    }
    if (!content || !content.trim()) {
      return res.status(400).json({ success: false, message: 'Page content is required.' });
    }

    const updatedBy = req.user?.email || 'admin';

    // Check if page exists
    const check = await db.query('SELECT id FROM legal_pages WHERE slug = $1', [slug]);

    if (check.rows.length === 0) {
      // Upsert / insert if it doesn't exist
      await db.query(
        `INSERT INTO legal_pages (slug, title, summary, content, meta_title, meta_description, last_updated_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          slug,
          title.trim(),
          summary ? summary.trim() : '',
          content.trim(),
          meta_title ? meta_title.trim() : `${title.trim()} | Ghanashyam Budhathoki`,
          meta_description ? meta_description.trim() : (summary ? summary.trim() : ''),
          updatedBy
        ]
      );
    } else {
      await db.query(
        `UPDATE legal_pages
         SET title = $1, summary = $2, content = $3, meta_title = $4, meta_description = $5,
             last_updated_by = $6, updated_at = CURRENT_TIMESTAMP
         WHERE slug = $7`,
        [
          title.trim(),
          summary ? summary.trim() : '',
          content.trim(),
          meta_title ? meta_title.trim() : `${title.trim()} | Ghanashyam Budhathoki`,
          meta_description ? meta_description.trim() : (summary ? summary.trim() : ''),
          updatedBy,
          slug
        ]
      );
    }

    const updated = await db.query('SELECT * FROM legal_pages WHERE slug = $1', [slug]);

    res.json({
      success: true,
      message: 'Legal page updated successfully.',
      data: updated.rows[0]
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getLegalPage,
  listLegalPages,
  getLegalPageAdmin,
  updateLegalPage
};
