const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

let activeDb = null;
let dbType = 'postgres';

// PostgreSQL Pool setup
const pgConfig = process.env.DATABASE_URL
  ? { connectionString: process.env.DATABASE_URL }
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
      is_read INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      site_name TEXT DEFAULT 'Alex Morgan',
      tagline TEXT DEFAULT 'Senior Full Stack Engineer & Cloud Architect',
      logo_url TEXT,
      favicon_url TEXT,
      contact_email TEXT DEFAULT 'alex.morgan@example.com',
      contact_phone TEXT DEFAULT '+1 (555) 234-5678',
      address TEXT DEFAULT 'San Francisco, CA, USA',
      social_links TEXT,
      footer_text TEXT,
      copyright_text TEXT,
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
      about_title TEXT DEFAULT 'Crafting exceptional digital products with over 8 years of engineering mastery',
      about_description TEXT,
      about_image TEXT,
      about_experience_years TEXT DEFAULT '8+',
      about_projects_completed TEXT DEFAULT '120+',
      about_happy_clients TEXT DEFAULT '98%',
      services_section_title TEXT DEFAULT 'Specialized Engineering Services',
      services_section_subtitle TEXT DEFAULT 'End-to-end digital capabilities designed to scale your business.',
      blog_section_title TEXT DEFAULT 'Latest Technical Insights',
      blog_section_subtitle TEXT DEFAULT 'Articles, case studies, and engineering tutorials on modern web stacks.',
      contact_cta_title TEXT DEFAULT 'Have a project in mind? Let us build something extraordinary.',
      contact_cta_description TEXT DEFAULT 'Reach out today for a consultation or project quote. I respond within 24 hours.',
      contact_cta_btn_text TEXT DEFAULT 'Start a Conversation',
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
  `);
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
    return 'postgres';
  } catch (err) {
    console.warn('⚠️  PostgreSQL connection not reachable (' + err.message + ').');
    console.warn('⚡ Using embedded SQLite database fallback so application runs immediately without downtime.');
    console.warn('👉 To switch to PostgreSQL anytime, start PostgreSQL on port 5432 and set DATABASE_URL in .env');
    dbType = 'sqlite';
    initSqliteFallback();
    return 'sqlite';
  }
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
        if (returningField === 'id' || returningField === '*') {
          const selectIdStmt = sqliteDb.prepare('SELECT * FROM ' + getTableName(sqliteQuery) + ' WHERE id = ?');
          const created = selectIdStmt.get(info.lastInsertRowid);
          if (created) rows = [created];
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
