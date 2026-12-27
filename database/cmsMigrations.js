const db = require('../config/database');

async function ensureHomepageStatisticsMigration() {
  await db.query(
    `CREATE TABLE IF NOT EXISTS app_migrations (
       name TEXT PRIMARY KEY,
       applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
     )`
  );

  const migrationName = 'central-homepage-statistics-v1';
  const applied = await db.query('SELECT name FROM app_migrations WHERE name = $1', [migrationName]);
  if (!applied.rows.length) {
    await db.query(
      `UPDATE homepage_content
       SET about_experience_years = CASE
             WHEN about_experience_years IN ('8+', '8+ Years') THEN '2+'
             ELSE about_experience_years
           END,
           about_projects_completed = CASE
             WHEN about_projects_completed IN ('120+', '120+ Projects') THEN '12+'
             ELSE about_projects_completed
           END,
           about_happy_clients = CASE
             WHEN about_happy_clients IN ('98%', '99.4% SLA') THEN '99.4%'
             ELSE about_happy_clients
           END
       WHERE about_experience_years IN ('8+', '8+ Years')
          OR about_projects_completed IN ('120+', '120+ Projects')
          OR about_happy_clients IN ('98%', '99.4% SLA')`
    );
    await db.query('INSERT INTO app_migrations (name) VALUES ($1)', [migrationName]);
  }

  const titleMigrationName = 'cms-homepage-about-title-v1';
  const titleMigration = await db.query(
    'SELECT name FROM app_migrations WHERE name = $1',
    [titleMigrationName]
  );
  if (!titleMigration.rows.length) {
    await db.query(
      `UPDATE homepage_content
       SET about_title = 'Crafting exceptional digital products with thoughtful engineering'
       WHERE about_title = 'Crafting exceptional digital products with over 8 years of engineering mastery'`
    );
    await db.query('INSERT INTO app_migrations (name) VALUES ($1)', [titleMigrationName]);
  }

  const bannerGalleryMigrationName = 'homepage-banner-gallery-v1';
  const bannerGalleryMigration = await db.query(
    'SELECT name FROM app_migrations WHERE name = $1',
    [bannerGalleryMigrationName]
  );
  if (!bannerGalleryMigration.rows.length) {
    const settings = await db.query('SELECT id, share_image_url FROM settings');
    for (const setting of settings.rows) {
      const urls = setting.share_image_url ? [setting.share_image_url] : [];
      await db.query('UPDATE settings SET share_image_urls = $1 WHERE id = $2', [
        JSON.stringify(urls), setting.id
      ]);
    }
    await db.query('INSERT INTO app_migrations (name) VALUES ($1)', [bannerGalleryMigrationName]);
  }
}

module.exports = ensureHomepageStatisticsMigration;
