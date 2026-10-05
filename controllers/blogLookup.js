const db = require('../config/database');

async function findBlogByIdentifier(identifier) {
  const value = String(identifier || '').trim();
  if (!value) return null;

  const numericId = Number(value);
  const isNumericId = /^\d+$/.test(value) && Number.isSafeInteger(numericId);
  const result = isNumericId
    ? await db.query('SELECT id, status, view_count FROM blogs WHERE id = $1', [numericId])
    : await db.query('SELECT id, status, view_count FROM blogs WHERE slug = $1', [value]);

  return result.rows[0] || null;
}

module.exports = { findBlogByIdentifier };