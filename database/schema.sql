-- PostgreSQL Schema for Portfolio CMS

-- 1. Admin Users
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(50) DEFAULT 'admin',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Blog Categories
CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  slug VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Blog Tags
CREATE TABLE IF NOT EXISTS tags (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  slug VARCHAR(100) NOT NULL UNIQUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Blogs
CREATE TABLE IF NOT EXISTS blogs (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL UNIQUE,
  excerpt TEXT,
  content TEXT NOT NULL,
  featured_image VARCHAR(500),
  category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  author_name VARCHAR(100) DEFAULT 'Admin',
  status VARCHAR(50) DEFAULT 'draft',
  is_pinned BOOLEAN NOT NULL DEFAULT FALSE,
  view_count INTEGER DEFAULT 0,
  seo_title VARCHAR(255),
  seo_description TEXT,
  published_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. Blog Tags Junction
CREATE TABLE IF NOT EXISTS blog_tags (
  blog_id INTEGER REFERENCES blogs(id) ON DELETE CASCADE,
  tag_id INTEGER REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (blog_id, tag_id)
);

-- 6. Comments
CREATE TABLE IF NOT EXISTS comments (
  id SERIAL PRIMARY KEY,
  blog_id INTEGER REFERENCES blogs(id) ON DELETE CASCADE,
  author_name VARCHAR(100) NOT NULL,
  author_email VARCHAR(255) NOT NULL,
  comment_text TEXT NOT NULL,
  admin_reply TEXT,
  status VARCHAR(50) DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
ALTER TABLE comments ADD COLUMN IF NOT EXISTS admin_reply TEXT;

-- 7. Services
CREATE TABLE IF NOT EXISTS services (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  short_description TEXT NOT NULL,
  long_description TEXT,
  icon VARCHAR(100),
  image VARCHAR(500),
  features TEXT,
  cta_text VARCHAR(100) DEFAULT 'Get Started',
  cta_url VARCHAR(255) DEFAULT '/contact.html',
  display_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 8. Contact Messages
CREATE TABLE IF NOT EXISTS contact_messages (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(50),
  subject VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  preferred_date DATE,
  preferred_time VARCHAR(5),
  preferred_timezone VARCHAR(64),
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE contact_messages ADD COLUMN IF NOT EXISTS preferred_date DATE;
ALTER TABLE contact_messages ADD COLUMN IF NOT EXISTS preferred_time VARCHAR(5);
ALTER TABLE contact_messages ADD COLUMN IF NOT EXISTS preferred_timezone VARCHAR(64);

CREATE TABLE IF NOT EXISTS contact_message_replies (
  id SERIAL PRIMARY KEY,
  contact_message_id INTEGER NOT NULL REFERENCES contact_messages(id) ON DELETE CASCADE,
  reply_text TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 9. Website Settings
CREATE TABLE IF NOT EXISTS settings (
  id SERIAL PRIMARY KEY,
  site_name VARCHAR(255) DEFAULT 'Ghanashyam Budhathoki',
  tagline VARCHAR(255) DEFAULT 'Senior Full Stack Engineer & Cloud Architect',
  logo_url TEXT,
  favicon_url VARCHAR(500),
  contact_email VARCHAR(255) DEFAULT 'ghanashyambudhathoki04@gmail.com',
  contact_phone VARCHAR(50) DEFAULT '+9779865438982',
  address VARCHAR(255) DEFAULT 'Dolakha,Nepal',
  social_links TEXT,
  navigation_links TEXT,
  footer_links TEXT,
  footer_text TEXT,
  copyright_text VARCHAR(255),
  header_cta_text VARCHAR(100) DEFAULT 'Let''s Talk',
  header_cta_url VARCHAR(255) DEFAULT '/contact.html',
  project_availability BOOLEAN NOT NULL DEFAULT TRUE,
  booking_url TEXT NOT NULL DEFAULT '',
  resume_url TEXT NOT NULL DEFAULT '',
  cookie_gate_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  cookie_gate_title VARCHAR(120) NOT NULL DEFAULT 'Human Verification & Cookies',
  cookie_gate_message TEXT NOT NULL DEFAULT 'To access this portfolio, please complete the human verification and accept our cookie policy.',
  install_prompt_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  install_prompt_title VARCHAR(120) NOT NULL DEFAULT 'Install this website',
  install_prompt_message TEXT NOT NULL DEFAULT 'Add this portfolio to your home screen for quick access.',
  install_prompt_button_text VARCHAR(50) NOT NULL DEFAULT 'Install',
  share_image_url TEXT NOT NULL DEFAULT '',
  share_image_urls TEXT NOT NULL DEFAULT '[]',
  now_learning TEXT NOT NULL DEFAULT '',
  now_building TEXT NOT NULL DEFAULT '',
  now_looking_for TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE settings ALTER COLUMN logo_url TYPE TEXT USING logo_url::TEXT;
ALTER TABLE settings ADD COLUMN IF NOT EXISTS project_availability BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE settings ADD COLUMN IF NOT EXISTS booking_url TEXT NOT NULL DEFAULT '';
ALTER TABLE settings ADD COLUMN IF NOT EXISTS resume_url TEXT NOT NULL DEFAULT '';
ALTER TABLE settings ADD COLUMN IF NOT EXISTS navigation_links TEXT;
ALTER TABLE settings ADD COLUMN IF NOT EXISTS footer_links TEXT;
ALTER TABLE settings ADD COLUMN IF NOT EXISTS header_cta_text VARCHAR(100) DEFAULT 'Let''s Talk';
ALTER TABLE settings ADD COLUMN IF NOT EXISTS header_cta_url VARCHAR(255) DEFAULT '/contact.html';
ALTER TABLE settings ADD COLUMN IF NOT EXISTS cookie_gate_enabled BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE settings ADD COLUMN IF NOT EXISTS cookie_gate_title VARCHAR(120) NOT NULL DEFAULT 'Human Verification & Cookies';
ALTER TABLE settings ADD COLUMN IF NOT EXISTS cookie_gate_message TEXT NOT NULL DEFAULT 'To access this portfolio, please complete the human verification and accept our cookie policy.';
ALTER TABLE settings ADD COLUMN IF NOT EXISTS install_prompt_enabled BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE settings ADD COLUMN IF NOT EXISTS install_prompt_title VARCHAR(120) NOT NULL DEFAULT 'Install this website';
ALTER TABLE settings ADD COLUMN IF NOT EXISTS install_prompt_message TEXT NOT NULL DEFAULT 'Add this portfolio to your home screen for quick access.';
ALTER TABLE settings ADD COLUMN IF NOT EXISTS install_prompt_button_text VARCHAR(50) NOT NULL DEFAULT 'Install';
ALTER TABLE settings ADD COLUMN IF NOT EXISTS share_image_url TEXT NOT NULL DEFAULT '';
ALTER TABLE settings ADD COLUMN IF NOT EXISTS share_image_urls TEXT NOT NULL DEFAULT '[]';
ALTER TABLE settings ADD COLUMN IF NOT EXISTS now_learning TEXT NOT NULL DEFAULT '';
ALTER TABLE settings ADD COLUMN IF NOT EXISTS now_building TEXT NOT NULL DEFAULT '';
ALTER TABLE settings ADD COLUMN IF NOT EXISTS now_looking_for TEXT NOT NULL DEFAULT '';

-- 10. Homepage Content CMS
CREATE TABLE IF NOT EXISTS homepage_content (
  id SERIAL PRIMARY KEY,
  hero_badge VARCHAR(100) DEFAULT 'Available for new projects',
  hero_title VARCHAR(255) DEFAULT 'Building High-Performance Web Applications & Scalable Architectures',
  hero_description TEXT DEFAULT 'Full-stack software engineering with a focus on speed, elegant design, and rock-solid reliability.',
  hero_image VARCHAR(500),
  hero_primary_cta_text VARCHAR(100) DEFAULT 'Explore Services',
  hero_primary_cta_url VARCHAR(255) DEFAULT '/services.html',
  hero_secondary_cta_text VARCHAR(100) DEFAULT 'Get in Touch',
  hero_secondary_cta_url VARCHAR(255) DEFAULT '/contact.html',
  about_title VARCHAR(255) DEFAULT 'Crafting exceptional digital products with thoughtful engineering',
  about_description TEXT,
  about_image VARCHAR(500),
  about_experience_years VARCHAR(50) DEFAULT '2+',
  about_projects_completed VARCHAR(50) DEFAULT '12+',
  about_happy_clients VARCHAR(50) DEFAULT '99.4%',
  services_section_title VARCHAR(255) DEFAULT 'Specialized Engineering Services',
  services_section_subtitle TEXT DEFAULT 'End-to-end digital capabilities designed to scale your business.',
  blog_section_title VARCHAR(255) DEFAULT 'Latest Technical Insights',
  blog_section_subtitle TEXT DEFAULT 'Articles, case studies, and engineering tutorials on modern web stacks.',
  contact_cta_title VARCHAR(255) DEFAULT 'Have a project in mind? Let us build something extraordinary.',
  contact_cta_description TEXT DEFAULT 'Reach out today for a consultation or project quote. I respond within 24 hours.',
  contact_cta_btn_text VARCHAR(100) DEFAULT 'Start a Conversation',
  contact_cta_btn_url VARCHAR(255) DEFAULT '/contact.html',
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
ALTER TABLE homepage_content ADD COLUMN IF NOT EXISTS contact_cta_btn_url VARCHAR(255) DEFAULT '/contact.html';

-- 11. View Tracking for Duplicate-Proof Views
CREATE TABLE IF NOT EXISTS view_tracking (
  id SERIAL PRIMARY KEY,
  blog_id INTEGER REFERENCES blogs(id) ON DELETE CASCADE,
  visitor_hash VARCHAR(64) NOT NULL,
  ip_address VARCHAR(50),
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 12. Persistent uploaded images (serverless-safe)
CREATE TABLE IF NOT EXISTS uploaded_assets (
  id SERIAL PRIMARY KEY,
  file_name VARCHAR(255) NOT NULL,
  content_type VARCHAR(100) NOT NULL,
  image_data BYTEA NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS uploaded_asset_chunks (
  upload_id VARCHAR(36) NOT NULL,
  chunk_index INTEGER NOT NULL,
  total_chunks INTEGER NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  content_type VARCHAR(100) NOT NULL,
  file_size INTEGER NOT NULL,
  chunk_data BYTEA NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (upload_id, chunk_index)
);

-- 13. Projects
CREATE TABLE IF NOT EXISTS projects (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  image VARCHAR(500),
  tech_stack TEXT NOT NULL DEFAULT '[]',
  live_url VARCHAR(500),
  github_url VARCHAR(500),
  problem_statement TEXT NOT NULL DEFAULT '',
  solution TEXT NOT NULL DEFAULT '',
  impact TEXT NOT NULL DEFAULT '',
  architecture TEXT NOT NULL DEFAULT '',
  display_order INTEGER NOT NULL DEFAULT 0,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_published BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
ALTER TABLE projects ADD COLUMN IF NOT EXISTS problem_statement TEXT NOT NULL DEFAULT '';
ALTER TABLE projects ADD COLUMN IF NOT EXISTS solution TEXT NOT NULL DEFAULT '';
ALTER TABLE projects ADD COLUMN IF NOT EXISTS impact TEXT NOT NULL DEFAULT '';
ALTER TABLE projects ADD COLUMN IF NOT EXISTS architecture TEXT NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS portfolio_events (
  id SERIAL PRIMARY KEY,
  event_type VARCHAR(40) NOT NULL,
  page_path VARCHAR(200) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS portfolio_visits (
  visit_id UUID PRIMARY KEY,
  visitor_key CHAR(64) NOT NULL,
  country_code CHAR(2),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_portfolio_visits_created_at
  ON portfolio_visits(created_at);
CREATE INDEX IF NOT EXISTS idx_portfolio_visits_country_created_at
  ON portfolio_visits(country_code, created_at);

-- 14. Testimonials; public submissions remain pending until an admin approves them.
CREATE TABLE IF NOT EXISTS testimonials (
  id SERIAL PRIMARY KEY,
  author_name VARCHAR(100) NOT NULL,
  author_email VARCHAR(255) NOT NULL,
  author_role VARCHAR(150),
  company VARCHAR(150),
  content TEXT NOT NULL,
  photo_url VARCHAR(500),
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
ALTER TABLE testimonials ADD COLUMN IF NOT EXISTS display_order INTEGER NOT NULL DEFAULT 0;

-- 15. Administrator-managed photo album
CREATE TABLE IF NOT EXISTS album_photos (
  id SERIAL PRIMARY KEY,
  image VARCHAR(500) NOT NULL,
  caption VARCHAR(500) NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create Indexes
CREATE INDEX IF NOT EXISTS idx_blogs_slug ON blogs(slug);
CREATE INDEX IF NOT EXISTS idx_blogs_status ON blogs(status);
CREATE INDEX IF NOT EXISTS idx_comments_blog_id ON comments(blog_id);
CREATE INDEX IF NOT EXISTS idx_comments_status ON comments(status);
CREATE INDEX IF NOT EXISTS idx_view_tracking_blog_visitor ON view_tracking(blog_id, visitor_hash, created_at);
CREATE INDEX IF NOT EXISTS idx_services_active_order ON services(is_active, display_order);
CREATE INDEX IF NOT EXISTS idx_projects_published_order ON projects(is_published, display_order);
CREATE INDEX IF NOT EXISTS idx_testimonials_status_created ON testimonials(status, created_at);
CREATE INDEX IF NOT EXISTS idx_album_photos_published_order ON album_photos(is_published, display_order, id);
CREATE INDEX IF NOT EXISTS idx_portfolio_events_created_type ON portfolio_events(created_at, event_type);

-- 16. Retrieved AI knowledge, administrator instructions, configuration, and instruction history
CREATE TABLE IF NOT EXISTS ai_knowledge_documents (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  category VARCHAR(100) NOT NULL DEFAULT 'general',
  source_type VARCHAR(20) NOT NULL DEFAULT 'custom',
  source_url TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS ai_knowledge_chunks (
  id SERIAL PRIMARY KEY,
  document_id INTEGER NOT NULL REFERENCES ai_knowledge_documents(id) ON DELETE CASCADE,
  chunk_index INTEGER NOT NULL,
  content TEXT NOT NULL,
  embedding TEXT NOT NULL DEFAULT '[]',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (document_id, chunk_index)
);

CREATE TABLE IF NOT EXISTS ai_instructions (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  topic VARCHAR(100) NOT NULL DEFAULT 'all',
  condition_text TEXT NOT NULL DEFAULT '',
  instruction TEXT NOT NULL,
  priority INTEGER NOT NULL DEFAULT 100,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS ai_instruction_versions (
  id SERIAL PRIMARY KEY,
  instruction_id INTEGER NOT NULL,
  title VARCHAR(255) NOT NULL,
  topic VARCHAR(100) NOT NULL,
  condition_text TEXT NOT NULL,
  instruction TEXT NOT NULL,
  priority INTEGER NOT NULL,
  is_active BOOLEAN NOT NULL,
  changed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  changed_by VARCHAR(255) NOT NULL DEFAULT 'admin'
);

CREATE TABLE IF NOT EXISTS ai_configuration (
  id INTEGER PRIMARY KEY,
  model VARCHAR(100) NOT NULL DEFAULT 'openai/gpt-4.1-mini',
  web_search_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS ai_schema_migrations (
  name VARCHAR(150) PRIMARY KEY,
  applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_ai_knowledge_active ON ai_knowledge_documents(is_active, source_type);
CREATE INDEX IF NOT EXISTS idx_ai_chunks_document ON ai_knowledge_chunks(document_id, chunk_index);
CREATE INDEX IF NOT EXISTS idx_ai_instructions_active ON ai_instructions(is_active, priority);
CREATE INDEX IF NOT EXISTS idx_ai_instruction_versions_id ON ai_instruction_versions(instruction_id, changed_at);
