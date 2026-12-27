const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

let activeDb = null;
let dbType = 'postgres';

// PostgreSQL Pool setup
const pgConnectionString = process.env.NEON_DATABASE_URL || process.env.DATABASE_URL;
const pgConfig = pgConnectionString
  ? { connectionString: pgConnectionString }
  : {
      host: process.env.PGHOST || 'localhost',
      port: parseInt(process.env.PGPORT || '5432', 10),
      user: process.env.PGUSER || 'postgres',
      password: process.env.PGPASSWORD || 'postgres',
      database: process.env.PGDATABASE || 'portfolio_cms',
    };

const pgPool = new Pool(pgConfig);

// Fallback SQLite Database in case PostgreSQL server is not yet running locally
let sqliteDb = null;

function initSqliteFallback() {
  const { DatabaseSync } = require('node:sqlite');
  const dataDir = process.env.VERCEL
    ? path.join('/tmp', 'portfolio-data')
    : path.join(__dirname, '..', 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  const dbPath = path.join(dataDir, 'cms.db');
  sqliteDb = new DatabaseSync(dbPath);
  sqliteDb.exec('PRAGMA foreign_keys = ON;');
  
  // Create SQLite equivalent schema
  sqliteDb.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT DEFAULT 'admin',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      slug TEXT NOT NULL UNIQUE,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS tags (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      slug TEXT NOT NULL UNIQUE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS blogs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      excerpt TEXT,
      content TEXT NOT NULL,
      featured_image TEXT,
      category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
      author_name TEXT DEFAULT 'Admin',
      status TEXT DEFAULT 'draft',
      is_pinned INTEGER NOT NULL DEFAULT 0,
      view_count INTEGER DEFAULT 0,
      seo_title TEXT,
      seo_description TEXT,
      published_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS blog_tags (
      blog_id INTEGER REFERENCES blogs(id) ON DELETE CASCADE,
      tag_id INTEGER REFERENCES tags(id) ON DELETE CASCADE,
      PRIMARY KEY (blog_id, tag_id)
    );
    CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      blog_id INTEGER REFERENCES blogs(id) ON DELETE CASCADE,
      author_name TEXT NOT NULL,
      author_email TEXT NOT NULL,
      comment_text TEXT NOT NULL,
      admin_reply TEXT,
      status TEXT DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      short_description TEXT NOT NULL,
      long_description TEXT,
      icon TEXT,
      image TEXT,
      features TEXT,
      cta_text TEXT DEFAULT 'Get Started',
      cta_url TEXT DEFAULT '/contact.html',
      display_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS contact_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      preferred_date TEXT,
      preferred_time TEXT,
      preferred_timezone TEXT,
      is_read INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS contact_message_replies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      contact_message_id INTEGER NOT NULL REFERENCES contact_messages(id) ON DELETE CASCADE,
      reply_text TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      site_name TEXT DEFAULT 'Ghanashyam Budhathoki',
      tagline TEXT DEFAULT 'Senior Full Stack Engineer & Cloud Architect',
      logo_url TEXT,
      favicon_url TEXT,
      contact_email TEXT DEFAULT 'ghanashyambudhathoki04@gmail.com',
      contact_phone TEXT DEFAULT '+9779865438982',
      address TEXT DEFAULT 'Dolakha,Nepal',
      social_links TEXT,
      navigation_links TEXT,
      footer_links TEXT,
      footer_text TEXT,
      copyright_text TEXT,
      header_cta_text TEXT DEFAULT 'Let''s Talk',
      header_cta_url TEXT DEFAULT '/contact.html',
      project_availability INTEGER NOT NULL DEFAULT 1,
      booking_url TEXT NOT NULL DEFAULT '',
      resume_url TEXT NOT NULL DEFAULT '',
      cookie_gate_enabled INTEGER NOT NULL DEFAULT 1,
      cookie_gate_title TEXT NOT NULL DEFAULT 'Human Verification & Cookies',
      cookie_gate_message TEXT NOT NULL DEFAULT 'To access this portfolio, please complete the human verification and accept our cookie policy.',
      install_prompt_enabled INTEGER NOT NULL DEFAULT 1,
      install_prompt_title TEXT NOT NULL DEFAULT 'Install this website',
      install_prompt_message TEXT NOT NULL DEFAULT 'Add this portfolio to your home screen for quick access.',
      install_prompt_button_text TEXT NOT NULL DEFAULT 'Install',
      share_image_url TEXT NOT NULL DEFAULT '',
      now_learning TEXT NOT NULL DEFAULT '',
      now_building TEXT NOT NULL DEFAULT '',
      now_looking_for TEXT NOT NULL DEFAULT '',
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS homepage_content (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      hero_badge TEXT DEFAULT 'Available for new projects',
      hero_title TEXT DEFAULT 'Building High-Performance Web Applications & Scalable Architectures',
      hero_description TEXT DEFAULT 'Full-stack software engineering with a focus on speed, elegant design, and rock-solid reliability.',
      hero_image TEXT,
      hero_primary_cta_text TEXT DEFAULT 'Explore Services',
      hero_primary_cta_url TEXT DEFAULT '/services.html',
      hero_secondary_cta_text TEXT DEFAULT 'Get in Touch',
      hero_secondary_cta_url TEXT DEFAULT '/contact.html',
      about_title TEXT DEFAULT 'Crafting exceptional digital products with thoughtful engineering',
      about_description TEXT,
      about_image TEXT,
      about_experience_years TEXT DEFAULT '2+',
      about_projects_completed TEXT DEFAULT '12+',
      about_happy_clients TEXT DEFAULT '99.4%',
      services_section_title TEXT DEFAULT 'Specialized Engineering Services',
      services_section_subtitle TEXT DEFAULT 'End-to-end digital capabilities designed to scale your business.',
      blog_section_title TEXT DEFAULT 'Latest Technical Insights',
      blog_section_subtitle TEXT DEFAULT 'Articles, case studies, and engineering tutorials on modern web stacks.',
      contact_cta_title TEXT DEFAULT 'Have a project in mind? Let us build something extraordinary.',
      contact_cta_description TEXT DEFAULT 'Reach out today for a consultation or project quote. I respond within 24 hours.',
      contact_cta_btn_text TEXT DEFAULT 'Start a Conversation',
      contact_cta_btn_url TEXT DEFAULT '/contact.html',
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS view_tracking (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      blog_id INTEGER REFERENCES blogs(id) ON DELETE CASCADE,
      visitor_hash TEXT NOT NULL,
      ip_address TEXT,
      user_agent TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS uploaded_assets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      file_name TEXT NOT NULL,
      content_type TEXT NOT NULL,
      image_data BLOB NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS uploaded_asset_chunks (
      upload_id TEXT NOT NULL,
      chunk_index INTEGER NOT NULL,
      total_chunks INTEGER NOT NULL,
      file_name TEXT NOT NULL,
      content_type TEXT NOT NULL,
      file_size INTEGER NOT NULL,
      chunk_data BLOB NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (upload_id, chunk_index)
    );
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      image TEXT,
      tech_stack TEXT NOT NULL DEFAULT '[]',
      live_url TEXT,
      github_url TEXT,
      problem_statement TEXT NOT NULL DEFAULT '',
      solution TEXT NOT NULL DEFAULT '',
      impact TEXT NOT NULL DEFAULT '',
      architecture TEXT NOT NULL DEFAULT '',
      display_order INTEGER NOT NULL DEFAULT 0,
      is_featured INTEGER NOT NULL DEFAULT 0,
      is_published INTEGER NOT NULL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS testimonials (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      author_name TEXT NOT NULL,
      author_email TEXT NOT NULL,
      author_role TEXT,
      company TEXT,
      content TEXT NOT NULL,
      photo_url TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      display_order INTEGER NOT NULL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS album_photos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      image TEXT NOT NULL,
      caption TEXT NOT NULL,
      display_order INTEGER NOT NULL DEFAULT 0,
      is_published INTEGER NOT NULL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS portfolio_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_type TEXT NOT NULL,
      page_path TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS portfolio_visits (
      visit_id TEXT PRIMARY KEY,
      visitor_key TEXT NOT NULL,
      country_code TEXT,
      created_at DATETIME NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );
    CREATE INDEX IF NOT EXISTS idx_portfolio_visits_created_at
      ON portfolio_visits(created_at);
    CREATE INDEX IF NOT EXISTS idx_portfolio_visits_country_created_at
      ON portfolio_visits(country_code, created_at);
  `);

  const commentColumns = new Set(
    sqliteDb.prepare('PRAGMA table_info(comments)').all().map(column => column.name)
  );
  if (!commentColumns.has('admin_reply')) {
    sqliteDb.exec('ALTER TABLE comments ADD COLUMN admin_reply TEXT');
  }

  const settingsColumns = new Set(
    sqliteDb.prepare('PRAGMA table_info(settings)').all().map(column => column.name)
  );
  if (!settingsColumns.has('project_availability')) {
    sqliteDb.exec('ALTER TABLE settings ADD COLUMN project_availability INTEGER NOT NULL DEFAULT 1');
  }
  if (!settingsColumns.has('booking_url')) {
    sqliteDb.exec("ALTER TABLE settings ADD COLUMN booking_url TEXT NOT NULL DEFAULT ''");
  }
  if (!settingsColumns.has('resume_url')) {
    sqliteDb.exec("ALTER TABLE settings ADD COLUMN resume_url TEXT NOT NULL DEFAULT ''");
  }
  if (!settingsColumns.has('navigation_links')) {
    sqliteDb.exec('ALTER TABLE settings ADD COLUMN navigation_links TEXT');
  }
  if (!settingsColumns.has('footer_links')) {
    sqliteDb.exec('ALTER TABLE settings ADD COLUMN footer_links TEXT');
  }
  if (!settingsColumns.has('header_cta_text')) {
    sqliteDb.exec("ALTER TABLE settings ADD COLUMN header_cta_text TEXT DEFAULT 'Let''s Talk'");
  }
  if (!settingsColumns.has('header_cta_url')) {
    sqliteDb.exec("ALTER TABLE settings ADD COLUMN header_cta_url TEXT DEFAULT '/contact.html'");
  }
  if (!settingsColumns.has('cookie_gate_enabled')) {
    sqliteDb.exec('ALTER TABLE settings ADD COLUMN cookie_gate_enabled INTEGER NOT NULL DEFAULT 1');
  }
  if (!settingsColumns.has('cookie_gate_title')) {
    sqliteDb.exec("ALTER TABLE settings ADD COLUMN cookie_gate_title TEXT NOT NULL DEFAULT 'Human Verification & Cookies'");
  }
  if (!settingsColumns.has('cookie_gate_message')) {
    sqliteDb.exec("ALTER TABLE settings ADD COLUMN cookie_gate_message TEXT NOT NULL DEFAULT 'To access this portfolio, please complete the human verification and accept our cookie policy.'");
  }
  if (!settingsColumns.has('install_prompt_enabled')) {
    sqliteDb.exec('ALTER TABLE settings ADD COLUMN install_prompt_enabled INTEGER NOT NULL DEFAULT 1');
  }
  if (!settingsColumns.has('install_prompt_title')) {
    sqliteDb.exec("ALTER TABLE settings ADD COLUMN install_prompt_title TEXT NOT NULL DEFAULT 'Install this website'");
  }
  if (!settingsColumns.has('install_prompt_message')) {
    sqliteDb.exec("ALTER TABLE settings ADD COLUMN install_prompt_message TEXT NOT NULL DEFAULT 'Add this portfolio to your home screen for quick access.'");
  }
  if (!settingsColumns.has('install_prompt_button_text')) {
    sqliteDb.exec("ALTER TABLE settings ADD COLUMN install_prompt_button_text TEXT NOT NULL DEFAULT 'Install'");
  }
  if (!settingsColumns.has('share_image_url')) {
    sqliteDb.exec("ALTER TABLE settings ADD COLUMN share_image_url TEXT NOT NULL DEFAULT ''");
  }
  for (const column of ['now_learning', 'now_building', 'now_looking_for']) {
    if (!settingsColumns.has(column)) {
      sqliteDb.exec(`ALTER TABLE settings ADD COLUMN ${column} TEXT NOT NULL DEFAULT ''`);
    }
  }
  if (!settingsColumns.has('share_image_urls')) {
    sqliteDb.exec("ALTER TABLE settings ADD COLUMN share_image_urls TEXT NOT NULL DEFAULT '[]'");
  }

  const homepageColumns = new Set(
    sqliteDb.prepare('PRAGMA table_info(homepage_content)').all().map(column => column.name)
  );
  if (!homepageColumns.has('contact_cta_btn_url')) {
    sqliteDb.exec("ALTER TABLE homepage_content ADD COLUMN contact_cta_btn_url TEXT DEFAULT '/contact.html'");
  }

  const projectColumns = new Set(
    sqliteDb.prepare('PRAGMA table_info(projects)').all().map(column => column.name)
  );
  for (const column of ['problem_statement', 'solution', 'impact', 'architecture']) {
    if (!projectColumns.has(column)) {
      sqliteDb.exec(`ALTER TABLE projects ADD COLUMN ${column} TEXT NOT NULL DEFAULT ''`);
    }
  }

  const contactColumns = new Set(
    sqliteDb.prepare('PRAGMA table_info(contact_messages)').all().map(column => column.name)
  );
  if (!contactColumns.has('preferred_date')) {
    sqliteDb.exec('ALTER TABLE contact_messages ADD COLUMN preferred_date TEXT');
  }
  if (!contactColumns.has('preferred_time')) {
    sqliteDb.exec('ALTER TABLE contact_messages ADD COLUMN preferred_time TEXT');
  }
  if (!contactColumns.has('preferred_timezone')) {
    sqliteDb.exec('ALTER TABLE contact_messages ADD COLUMN preferred_timezone TEXT');
  }

  const testimonialColumns = new Set(
    sqliteDb.prepare('PRAGMA table_info(testimonials)').all().map(column => column.name)
  );
  if (!testimonialColumns.has('display_order')) {
    sqliteDb.exec('ALTER TABLE testimonials ADD COLUMN display_order INTEGER NOT NULL DEFAULT 0');
  }
}

/**
 * Initialize Database connection and verify tables
 */
async function initializeDatabase() {
  try {
    const client = await pgPool.connect();
    console.log('🐘 Connected to PostgreSQL database successfully!');
    dbType = 'postgres';
    
    // Read and run PostgreSQL schema
    const schemaPath = path.join(__dirname, '..', 'database', 'schema.sql');
    if (fs.existsSync(schemaPath)) {
      const schemaSql = fs.readFileSync(schemaPath, 'utf8');
      await client.query(schemaSql);
      console.log('✅ PostgreSQL schema verified and up to date.');
    }
    client.release();
    await ensureGeneralBlogCategory();
    return 'postgres';
  } catch (err) {
    if (process.env.VERCEL) {
      throw new Error('PostgreSQL is required on Vercel. Configure DATABASE_URL to a reachable persistent database.', { cause: err });
    }

    console.warn('⚠️  PostgreSQL connection not reachable (' + err.message + ').');
    console.warn('⚡ Using embedded SQLite database fallback so application runs immediately without downtime.');
    console.warn('👉 To switch to PostgreSQL anytime, start PostgreSQL on port 5432 and set DATABASE_URL in .env');
    dbType = 'sqlite';
    initSqliteFallback();
    await ensureGeneralBlogCategory();
    return 'sqlite';
  }
}

async function ensureGeneralBlogCategory() {
  await query(
    `INSERT INTO categories (name, slug, description)
     VALUES ($1, $2, $3)
     ON CONFLICT DO NOTHING`,
    ['General', 'general', 'General articles and updates.']
  );
}

/**
 * Unified query method compatible with PostgreSQL ($1, $2 parameters)
 */
async function query(text, params = []) {
  if (dbType === 'postgres') {
    return await pgPool.query(text, params);
  }

  // SQLite Adapter: converts $1, $2, ... to ? for SQLite
  let sqliteQuery = text.replace(/\$(\d+)/g, '?');

  // Handle PostgreSQL-specific syntax replacements for SQLite compatibility
  // ILIKE -> LIKE
  sqliteQuery = sqliteQuery.replace(/\bILIKE\b/gi, 'LIKE');
  // INTERVAL '3 hours' -> datetime('now', '-3 hours')
  sqliteQuery = sqliteQuery.replace(/NOW\(\)\s*-\s*INTERVAL\s*'(\d+)\s*hours'/gi, "datetime('now', '-$1 hours')");
  sqliteQuery = sqliteQuery.replace(/CURRENT_TIMESTAMP\s*-\s*INTERVAL\s*'(\d+)\s*hours'/gi, "datetime('now', '-$1 hours')");
  // Standalone NOW() -> CURRENT_TIMESTAMP
  sqliteQuery = sqliteQuery.replace(/\bNOW\(\)/gi, "CURRENT_TIMESTAMP");

  // Handle RETURNING id clause in SQLite
  const isReturning = /RETURNING\s+([a-zA-Z0-9_,\s*]+)$/i.test(sqliteQuery.trim());
  let returningField = null;
  if (isReturning) {
    const match = sqliteQuery.match(/RETURNING\s+([a-zA-Z0-9_,\s*]+)$/i);
    if (match) returningField = match[1].trim();
    sqliteQuery = sqliteQuery.replace(/RETURNING\s+([a-zA-Z0-9_,\s*]+)$/i, '').trim();
  }

  const isSelect = /^\s*SELECT/i.test(sqliteQuery);

  // Normalize params for SQLite (Dates to ISO string, Booleans to 1/0, undefined to null)
  const normalizedParams = params.map((p) => {
    if (p instanceof Date) return p.toISOString();
    if (typeof p === 'boolean') return p ? 1 : 0;
    if (p === undefined) return null;
    return p;
  });

  try {
    const stmt = sqliteDb.prepare(sqliteQuery);
    if (isSelect) {
      const rows = stmt.all(...normalizedParams);
      return { rows, rowCount: rows.length };
    } else {
      const info = stmt.run(...normalizedParams);
      let rows = [];
      if (isReturning) {
        const tableName = getTableName(sqliteQuery);
        if (tableName) {
          try {
            const selectIdStmt = sqliteDb.prepare(`SELECT * FROM ${tableName} WHERE id = ?`);
            const created = selectIdStmt.get(info.lastInsertRowid);
            if (created) rows = [created];
          } catch (retErr) {
            // Ignore if table has no id column
          }
        }
      }
      return { rows, rowCount: info.changes, lastInsertRowid: info.lastInsertRowid };
    }
  } catch (error) {
    console.error('Database query error:', error.message, '\nSQL:', sqliteQuery, '\nParams:', params);
    throw error;
  }
}

function getTableName(queryText) {
  const insertMatch = queryText.match(/INSERT\s+INTO\s+([a-zA-Z0-9_]+)/i);
  if (insertMatch) return insertMatch[1];
  const updateMatch = queryText.match(/UPDATE\s+([a-zA-Z0-9_]+)/i);
  if (updateMatch) return updateMatch[1];
  const deleteMatch = queryText.match(/DELETE\s+FROM\s+([a-zA-Z0-9_]+)/i);
  if (deleteMatch) return deleteMatch[1];
  return '';
}

function getDbType() {
  return dbType;
}

module.exports = {
  initializeDatabase,
  query,
  pgPool,
  getDbType
};
