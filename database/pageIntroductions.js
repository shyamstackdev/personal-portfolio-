const db = require('../config/database');

const DEFAULT_PAGE_INTRODUCTIONS = [
  {
    page_key: 'about',
    badge: 'About Me',
    title: 'Programmer. Writer. Builder.',
    description: 'A look at the ideas, experience, and thoughtful engineering behind the products I build.'
  },
  {
    page_key: 'now',
    badge: 'A snapshot in progress',
    title: 'What I’m up to now',
    description: 'A short, honest update on what I’m learning, building, and open to.'
  },
  {
    page_key: 'services',
    badge: 'How I Can Help',
    title: 'Engineering for real-world products',
    description: 'From a clear technical foundation to reliable delivery, each engagement is shaped around your product, your users, and the systems behind it.'
  },
  {
    page_key: 'projects',
    badge: 'Selected work',
    title: 'Projects built to solve real problems.',
    description: 'Product case studies showing the problem, product approach, and experience behind each project.'
  },
  {
    page_key: 'album',
    badge: 'Album',
    title: 'Some Photos & Memories',
    description: 'A collection of moments, experiences, and memories captured along the way.'
  },
  {
    page_key: 'testimonials',
    badge: 'Kind words',
    title: 'Testimonials',
    description: 'Feedback from collaborators and clients.'
  },
  {
    page_key: 'articles',
    badge: 'Publications & Case Studies',
    title: 'Articles & Insights',
    description: 'Sharing lessons learned from architecting production microservices, database optimizations, and clean frontend engineering.'
  },
  {
    page_key: 'contact',
    badge: 'Start a Conversation',
    title: 'Let’s Build Something Exceptional',
    description: 'Have an upcoming software build, system overhaul, or cloud engineering challenge? Fill in the details below and I’ll respond within 24 hours.'
  }
];

async function ensurePageIntroductions() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS page_introductions (
      page_key VARCHAR(40) PRIMARY KEY,
      badge VARCHAR(100) NOT NULL DEFAULT '',
      title VARCHAR(200) NOT NULL,
      description VARCHAR(1000) NOT NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  for (const page of DEFAULT_PAGE_INTRODUCTIONS) {
    await db.query(
      `INSERT INTO page_introductions (page_key, badge, title, description)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (page_key) DO NOTHING`,
      [page.page_key, page.badge, page.title, page.description]
    );
  }
}

module.exports = { ensurePageIntroductions, DEFAULT_PAGE_INTRODUCTIONS };
