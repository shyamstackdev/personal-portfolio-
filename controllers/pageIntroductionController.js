const db = require('../config/database');
const { DEFAULT_PAGE_INTRODUCTIONS } = require('../database/pageIntroductions');

const pageKeys = new Set(DEFAULT_PAGE_INTRODUCTIONS.map(page => page.page_key));

async function getPageIntroductions(req, res, next) {
  try {
    const result = await db.query(
      'SELECT page_key, badge, title, description FROM page_introductions ORDER BY page_key'
    );
    res.json({ success: true, data: result.rows });
  } catch (error) {
    next(error);
  }
}

async function updatePageIntroduction(req, res, next) {
  const { pageKey } = req.params;
  const { badge, title, description } = req.body || {};

  if (!pageKeys.has(pageKey)) {
    return res.status(404).json({ success: false, message: 'Page introduction not found.' });
  }
  if (typeof badge !== 'string' || badge.trim().length > 100
    || typeof title !== 'string' || !title.trim() || title.trim().length > 200
    || typeof description !== 'string' || !description.trim() || description.trim().length > 1000) {
    return res.status(400).json({
      success: false,
      message: 'Provide a badge (up to 100 characters), title (up to 200 characters), and description (up to 1,000 characters).'
    });
  }

  try {
    await db.query(
      `UPDATE page_introductions
       SET badge = $1, title = $2, description = $3, updated_at = CURRENT_TIMESTAMP
       WHERE page_key = $4`,
      [badge.trim(), title.trim(), description.trim(), pageKey]
    );
    const result = await db.query(
      'SELECT page_key, badge, title, description FROM page_introductions WHERE page_key = $1',
      [pageKey]
    );
    if (!result.rows.length) {
      return res.status(404).json({ success: false, message: 'Page introduction not found.' });
    }
    res.json({ success: true, message: 'Page introduction updated.', data: result.rows[0] });
  } catch (error) {
    next(error);
  }
}

module.exports = { getPageIntroductions, updatePageIntroduction };
