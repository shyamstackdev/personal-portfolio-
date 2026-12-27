const db = require('../config/database');

async function ensureBlogPinningMigration() {
  if (db.getDbType() === 'postgres') {
    await db.query('ALTER TABLE blogs ADD COLUMN IF NOT EXISTS is_pinned BOOLEAN NOT NULL DEFAULT FALSE');
  } else {
    const columns = await db.query("SELECT name FROM pragma_table_info('blogs')");
    if (!columns.rows.some(column => column.name === 'is_pinned')) {
      await db.query('ALTER TABLE blogs ADD COLUMN is_pinned INTEGER NOT NULL DEFAULT 0');
    }
  }

  await db.query(`
    CREATE INDEX IF NOT EXISTS idx_blogs_pinned_published
    ON blogs(is_pinned, published_at DESC)
  `);
}

module.exports = ensureBlogPinningMigration;
