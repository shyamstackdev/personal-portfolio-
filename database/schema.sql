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
  status VARCHAR(50) DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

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
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 9. Website Settings
CREATE TABLE IF NOT EXISTS settings (
  id SERIAL PRIMARY KEY,
  site_name VARCHAR(255) DEFAULT 'Alex Morgan',
  tagline VARCHAR(255) DEFAULT 'Senior Full Stack Engineer & Cloud Architect',
  logo_url VARCHAR(500),
  favicon_url VARCHAR(500),
  contact_email VARCHAR(255) DEFAULT 'alex.morgan@example.com',
  contact_phone VARCHAR(50) DEFAULT '+1 (555) 234-5678',
  address VARCHAR(255) DEFAULT 'San Francisco, CA, USA',
  social_links TEXT,
  footer_text TEXT,
  copyright_text VARCHAR(255),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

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
  about_title VARCHAR(255) DEFAULT 'Crafting exceptional digital products with over 8 years of engineering mastery',
  about_description TEXT,
  about_image VARCHAR(500),
  about_experience_years VARCHAR(50) DEFAULT '8+',
  about_projects_completed VARCHAR(50) DEFAULT '120+',
  about_happy_clients VARCHAR(50) DEFAULT '98%',
  services_section_title VARCHAR(255) DEFAULT 'Specialized Engineering Services',
  services_section_subtitle TEXT DEFAULT 'End-to-end digital capabilities designed to scale your business.',
  blog_section_title VARCHAR(255) DEFAULT 'Latest Technical Insights',
  blog_section_subtitle TEXT DEFAULT 'Articles, case studies, and engineering tutorials on modern web stacks.',
  contact_cta_title VARCHAR(255) DEFAULT 'Have a project in mind? Let us build something extraordinary.',
  contact_cta_description TEXT DEFAULT 'Reach out today for a consultation or project quote. I respond within 24 hours.',
  contact_cta_btn_text VARCHAR(100) DEFAULT 'Start a Conversation',
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 11. View Tracking for Duplicate-Proof Views
CREATE TABLE IF NOT EXISTS view_tracking (
  id SERIAL PRIMARY KEY,
  blog_id INTEGER REFERENCES blogs(id) ON DELETE CASCADE,
  visitor_hash VARCHAR(64) NOT NULL,
  ip_address VARCHAR(50),
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create Indexes
CREATE INDEX IF NOT EXISTS idx_blogs_slug ON blogs(slug);
CREATE INDEX IF NOT EXISTS idx_blogs_status ON blogs(status);
CREATE INDEX IF NOT EXISTS idx_comments_blog_id ON comments(blog_id);
CREATE INDEX IF NOT EXISTS idx_comments_status ON comments(status);
CREATE INDEX IF NOT EXISTS idx_view_tracking_blog_visitor ON view_tracking(blog_id, visitor_hash, created_at);
CREATE INDEX IF NOT EXISTS idx_services_active_order ON services(is_active, display_order);
