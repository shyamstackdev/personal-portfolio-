const bcrypt = require('bcryptjs');
const db = require('../config/database');

async function seedDatabase() {
  console.log('🌱 Starting database seeding...');
  await db.initializeDatabase();

  // 1. Check if admin exists
  const existingUser = await db.query('SELECT * FROM users WHERE email = $1', ['admin@portfolio.com']);
  if (existingUser.rows.length === 0) {
    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash('Admin@123456', salt);
    await db.query(
      `INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4)`,
      ['Alex Morgan', 'admin@portfolio.com', passwordHash, 'admin']
    );
    console.log('👤 Admin user created: admin@portfolio.com / Admin@123456');
  } else {
    console.log('👤 Admin user already exists.');
  }

  // 2. Categories
  const categories = [
    { name: 'System Architecture', slug: 'system-architecture', desc: 'Scalable patterns, distributed systems, and backend design.' },
    { name: 'Full Stack Development', slug: 'full-stack-development', desc: 'Modern web engineering with Node.js, databases, and clean UI.' },
    { name: 'Cloud & DevOps', slug: 'cloud-and-devops', desc: 'Docker, CI/CD, Kubernetes, and reliable infrastructure.' },
    { name: 'Performance & Security', slug: 'performance-and-security', desc: 'Optimizing high-traffic apps and enterprise security.' }
  ];

  for (const cat of categories) {
    const existingCat = await db.query('SELECT id FROM categories WHERE slug = $1', [cat.slug]);
    if (existingCat.rows.length === 0) {
      await db.query(
        'INSERT INTO categories (name, slug, description) VALUES ($1, $2, $3)',
        [cat.name, cat.slug, cat.desc]
      );
    }
  }
  console.log('📁 Categories initialized.');

  // 3. Tags
  const tags = [
    { name: 'Node.js', slug: 'nodejs' },
    { name: 'PostgreSQL', slug: 'postgresql' },
    { name: 'Tailwind CSS', slug: 'tailwind-css' },
    { name: 'Architecture', slug: 'architecture' },
    { name: 'API Design', slug: 'api-design' },
    { name: 'Security', slug: 'security' }
  ];

  for (const t of tags) {
    const existingTag = await db.query('SELECT id FROM tags WHERE slug = $1', [t.slug]);
    if (existingTag.rows.length === 0) {
      await db.query('INSERT INTO tags (name, slug) VALUES ($1, $2)', [t.name, t.slug]);
    }
  }
  console.log('🏷️ Tags initialized.');

  // 4. Initial Blogs
  const blogsCount = await db.query('SELECT COUNT(*) as count FROM blogs');
  const count = parseInt(blogsCount.rows[0].count, 10);
  if (count === 0) {
    const catArch = await db.query('SELECT id FROM categories WHERE slug = $1', ['system-architecture']);
    const catFullStack = await db.query('SELECT id FROM categories WHERE slug = $1', ['full-stack-development']);
    const catPerf = await db.query('SELECT id FROM categories WHERE slug = $1', ['performance-and-security']);

    const archId = catArch.rows[0]?.id || null;
    const fullStackId = catFullStack.rows[0]?.id || null;
    const perfId = catPerf.rows[0]?.id || null;

    const sampleBlogs = [
      {
        title: 'Architecting Resilient Distributed Systems with Node.js and PostgreSQL',
        slug: 'architecting-resilient-distributed-systems-nodejs-postgresql',
        excerpt: 'Explore best practices for designing high-throughput services with connection pooling, idempotency, and transactional boundaries.',
        content: `<h2>Introduction to Modern Backend Reliability</h2>
<p>Building scalable backend architectures demands more than just running an Express server. In distributed environments where traffic spikes are common, every layer from connection management to database indexing must be deliberately constructed.</p>

<h3>1. Connection Pooling & Transaction Management</h3>
<p>Opening database connections on the fly introduces significant latency overhead. Utilizing persistent connection pools in PostgreSQL with parameterized queries prevents thread exhaustion and mitigates SQL injection vulnerabilities.</p>

<pre><code class="language-javascript">const { Pool } = require('pg');
const pool = new Pool({
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});</code></pre>

<h3>2. Idempotent API Design</h3>
<p>Network failures will happen. By attaching unique idempotency keys to mutating requests, your services can safely retry without duplicating records or charging cards twice.</p>

<h3>3. Real-Time View Counting with Anti-Duplicate Throttling</h3>
<p>Tracking metrics accurately requires database-backed recording while discarding bot spam. In our CMS, each view validates the client fingerprint against a time window before updating counters.</p>`,
        featured_image: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1200&q=80',
        category_id: archId,
        author_name: 'Alex Morgan',
        status: 'published',
        view_count: 142,
        seo_title: 'Architecting Resilient Distributed Systems | Alex Morgan',
        seo_description: 'Deep dive into Node.js, PostgreSQL connection pooling, and resilient system design.',
        published_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000)
      },
      {
        title: 'Zero-Framework Frontend Engineering: Clean HTML5, Vanilla JS, and Tailwind',
        slug: 'zero-framework-frontend-engineering-vanilla-js-tailwind',
        excerpt: 'Why omitting bulky client frameworks can yield lightning-fast load times, flawless SEO, and exceptional maintainability.',
        content: `<h2>The Power of Vanilla JavaScript in Modern Web Applications</h2>
<p>While frameworks like React and Vue dominate headlines, modern browser APIs and CSS utilities allow developers to create ultra-fast, responsive web applications without megabytes of JavaScript dependencies.</p>

<h3>Benefits of Modern Vanilla JavaScript:</h3>
<ul>
  <li><strong>Instant Page Speed:</strong> Zero compilation overhead for client execution.</li>
  <li><strong>Perfect Accessibility & SEO:</strong> Clean semantic HTML5 ensures search engines and screen readers parse content effortlessly.</li>
  <li><strong>Tailwind CSS Utility Design:</strong> Rapid prototyping with maintainable, predictable design tokens.</li>
</ul>

<p>When combined with RESTful Node.js APIs, vanilla JS components deliver instant state changes and silky-smooth user experiences.</p>`,
        featured_image: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?auto=format&fit=crop&w=1200&q=80',
        category_id: fullStackId,
        author_name: 'Alex Morgan',
        status: 'published',
        view_count: 98,
        seo_title: 'Zero-Framework Frontend Engineering | Alex Morgan',
        seo_description: 'Master clean HTML5, vanilla JavaScript, and Tailwind CSS for rapid web applications.',
        published_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
      },
      {
        title: 'Hardening Node.js APIs: Rate Limiting, HTTP-Only Cookies, and Input Sanitization',
        slug: 'hardening-nodejs-apis-security-best-practices',
        excerpt: 'Essential security guidelines for production Express applications to safeguard against CSRF, XSS, and credential stuffing.',
        content: `<h2>Enterprise Security for Modern Express Stacks</h2>
<p>Security should never be an afterthought. This comprehensive guide outlines the critical defenses implemented in our CMS platform.</p>

<h3>Key Security Measures:</h3>
<ol>
  <li><strong>HTTP-Only, Secure Cookies:</strong> Prevent client-side scripts from reading authentication tokens, completely neutralising token theft via XSS.</li>
  <li><strong>Brute Force Throttling:</strong> Applying granular rate limiters to authentication endpoints.</li>
  <li><strong>Strict Parameterized Queries:</strong> Guaranteeing immunity to SQL injection vulnerabilities.</li>
  <li><strong>Helmet HTTP Headers:</strong> Enforcing strict Content Security Policies and preventing MIME sniffing.</li>
</ol>`,
        featured_image: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=1200&q=80',
        category_id: perfId,
        author_name: 'Alex Morgan',
        status: 'published',
        view_count: 215,
        seo_title: 'Hardening Node.js APIs: Security Best Practices | Alex Morgan',
        seo_description: 'Production security guide for Express.js: secure cookies, rate limits, and sanitization.',
        published_at: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000)
      },
      {
        title: 'Building Enterprise Microservices: Lessons Learned from 50+ Deployments',
        slug: 'building-enterprise-microservices-lessons-learned',
        excerpt: 'Key trade-offs between monolithic architectures and microservices in real-world production environments.',
        content: `<h2>Monolith First or Distributed From Day One?</h2>
<p>Microservices introduce complexity in networking, telemetry, and distributed transactions. In this article, we examine when the boundary split is justified and how to maintain developer velocity.</p>`,
        featured_image: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80',
        category_id: archId,
        author_name: 'Alex Morgan',
        status: 'draft',
        view_count: 0,
        seo_title: 'Building Enterprise Microservices | Alex Morgan',
        seo_description: 'Microservices architecture lessons and production deployment strategies.',
        published_at: null
      }
    ];

    for (const b of sampleBlogs) {
      const inserted = await db.query(
        `INSERT INTO blogs (title, slug, excerpt, content, featured_image, category_id, author_name, status, view_count, seo_title, seo_description, published_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) RETURNING id`,
        [b.title, b.slug, b.excerpt, b.content, b.featured_image, b.category_id, b.author_name, b.status, b.view_count, b.seo_title, b.seo_description, b.published_at]
      );
      const blogId = inserted.rows[0]?.id;
      if (blogId) {
        // Attach tags
        const allTags = await db.query('SELECT id FROM tags LIMIT 2');
        for (const tg of allTags.rows) {
          await db.query('INSERT INTO blog_tags (blog_id, tag_id) VALUES ($1, $2)', [blogId, tg.id]);
        }
      }
    }
    console.log('📝 Sample blogs created.');
  }

  // 5. Sample Comments
  const commentsCount = await db.query('SELECT COUNT(*) as count FROM comments');
  if (parseInt(commentsCount.rows[0].count, 10) === 0) {
    const firstBlog = await db.query('SELECT id FROM blogs WHERE status = $1 LIMIT 1', ['published']);
    if (firstBlog.rows.length > 0) {
      const bId = firstBlog.rows[0].id;
      await db.query(
        `INSERT INTO comments (blog_id, author_name, author_email, comment_text, status)
         VALUES ($1, $2, $3, $4, $5)`,
        [bId, 'Sarah Jenkins', 'sarah.j@example.com', 'Superb breakdown on connection pooling! We reduced our P99 latency by 35% after implementing this approach.', 'approved']
      );
      await db.query(
        `INSERT INTO comments (blog_id, author_name, author_email, comment_text, status)
         VALUES ($1, $2, $3, $4, $5)`,
        [bId, 'Marcus Vance', 'marcus.v@example.com', 'How do you handle zero-downtime database schema migrations with high write traffic?', 'approved']
      );
      await db.query(
        `INSERT INTO comments (blog_id, author_name, author_email, comment_text, status)
         VALUES ($1, $2, $3, $4, $5)`,
        [bId, 'David Chen', 'david.c@example.com', 'Waiting for moderation test comment: Great read, thank you!', 'pending']
      );
      console.log('💬 Sample comments initialized (approved & pending).');
    }
  }

  // 6. Services
  const servicesCount = await db.query('SELECT COUNT(*) as count FROM services');
  if (parseInt(servicesCount.rows[0].count, 10) === 0) {
    const services = [
      {
        title: 'Full-Stack Web Application Development',
        short_description: 'End-to-end bespoke web applications engineered for speed, clean UX, and high scalability.',
        long_description: 'Complete product delivery from architectural blueprint to deployment. Utilizing Node.js, Express, PostgreSQL, and modern responsive frontends with rigorous testing and documentation.',
        icon: 'code-xml',
        image: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=800&q=80',
        features: JSON.stringify([
          'REST & GraphQL API Architecture',
          'Database Design & Query Optimization',
          'Responsive Tailwind CSS Interfaces',
          'Automated CI/CD Integration'
        ]),
        cta_text: 'Request Proposal',
        cta_url: '/contact.html',
        display_order: 1,
        is_active: true
      },
      {
        title: 'Cloud Infrastructure & DevOps Solutions',
        short_description: 'Automated, fault-tolerant cloud environments on AWS and Google Cloud with Docker and Kubernetes.',
        long_description: 'Design and implementation of cloud-native infrastructure with zero-downtime deployments, automated failover, load balancing, and comprehensive logging.',
        icon: 'cloud',
        image: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80',
        features: JSON.stringify([
          'Docker Containerization & Orchestration',
          'Infrastructure as Code (Terraform)',
          'Monitoring, Telemetry & PagerDuty Alerting',
          'Cost Optimization Audits'
        ]),
        cta_text: 'Schedule Cloud Audit',
        cta_url: '/contact.html',
        display_order: 2,
        is_active: true
      },
      {
        title: 'API Engineering & Systems Integration',
        short_description: 'High-throughput, secure microservices and third-party payment, CRM, and SaaS integrations.',
        long_description: 'Build enterprise-grade APIs equipped with rate limiting, OAuth/JWT security, webhook handling, and real-time streaming sockets.',
        icon: 'network',
        image: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=800&q=80',
        features: JSON.stringify([
          'Stripe, PayPal & Webhook Processing',
          'OAuth2, JWT & SSO Implementations',
          'Redis Caching & Queue Management',
          'Swagger/OpenAPI Documentation'
        ]),
        cta_text: 'Discuss Integration',
        cta_url: '/contact.html',
        display_order: 3,
        is_active: true
      },
      {
        title: 'Database Architecture & Performance Tuning',
        short_description: 'PostgreSQL and distributed database optimization, indexing strategies, and zero-loss migrations.',
        long_description: 'Turn sluggish queries into sub-millisecond lookups. We profile slow queries, redesign normalized schemas, implement connection pooling, and configure automated backups.',
        icon: 'database',
        image: 'https://images.unsplash.com/photo-1544383835-bda2bc66a55d?auto=format&fit=crop&w=800&q=80',
        features: JSON.stringify([
          'Query Execution Plan Profiling (EXPLAIN ANALYZE)',
          'B-Tree & GIN Index Optimization',
          'Read Replication & Partitioning',
          'Zero-Downtime Data Migration'
        ]),
        cta_text: 'Optimize Database',
        cta_url: '/contact.html',
        display_order: 4,
        is_active: true
      }
    ];

    for (const s of services) {
      await db.query(
        `INSERT INTO services (title, short_description, long_description, icon, image, features, cta_text, cta_url, display_order, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [s.title, s.short_description, s.long_description, s.icon, s.image, s.features, s.cta_text, s.cta_url, s.display_order, s.is_active ? 1 : 0]
      );
    }
    console.log('💼 Sample services created.');
  }

  // 7. Contact Messages
  const messagesCount = await db.query('SELECT COUNT(*) as count FROM contact_messages');
  if (parseInt(messagesCount.rows[0].count, 10) === 0) {
    await db.query(
      `INSERT INTO contact_messages (name, email, phone, subject, message, is_read)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      ['Elena Rostova', 'elena@fintechglobal.io', '+1 415-555-0199', 'Enterprise Platform Re-architecture', 'Hi Alex, we are looking for a Senior Architect to audit our backend microservices and design a robust PostgreSQL clustering strategy. Are you available for a discovery call next Tuesday?', 0]
    );
    await db.query(
      `INSERT INTO contact_messages (name, email, phone, subject, message, is_read)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      ['Jonathan Miller', 'jmiller@apexlabs.com', '+1 212-555-4321', 'Custom CMS & API Development', 'Hello! We saw your portfolio and are interested in engaging you for a 3-month contract to build our internal engineering portal. Please let us know your rates.', 1]
    );
    console.log('📬 Sample contact messages created.');
  }

  // 8. Settings
  const settingsCount = await db.query('SELECT COUNT(*) as count FROM settings');
  if (parseInt(settingsCount.rows[0].count, 10) === 0) {
    const socialLinks = JSON.stringify({
      github: 'https://github.com',
      linkedin: 'https://linkedin.com',
      twitter: 'https://twitter.com',
      facebook: 'https://facebook.com',
      whatsapp: 'https://wa.me/15552345678'
    });
    await db.query(
      `INSERT INTO settings (site_name, tagline, contact_email, contact_phone, address, social_links, footer_text, copyright_text)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        'Alex Morgan Portfolio',
        'Senior Full-Stack Software Engineer & Cloud Architect',
        'alex.morgan@portfolio.com',
        '+1 (555) 234-5678',
        'San Francisco, CA, USA',
        socialLinks,
        'Crafting robust digital experiences, scalable cloud infrastructure, and maintainable backend systems with precision engineering.',
        `© ${new Date().getFullYear()} Alex Morgan. All rights reserved.`
      ]
    );
    console.log('⚙️ Website settings initialized.');
  }

  // 9. Homepage CMS Content
  const homepageCount = await db.query('SELECT COUNT(*) as count FROM homepage_content');
  if (parseInt(homepageCount.rows[0].count, 10) === 0) {
    await db.query(
      `INSERT INTO homepage_content (
        hero_badge, hero_title, hero_description, hero_image,
        hero_primary_cta_text, hero_primary_cta_url, hero_secondary_cta_text, hero_secondary_cta_url,
        about_title, about_description, about_image,
        about_experience_years, about_projects_completed, about_happy_clients,
        services_section_title, services_section_subtitle,
        blog_section_title, blog_section_subtitle,
        contact_cta_title, contact_cta_description, contact_cta_btn_text
      ) VALUES (
        $1, $2, $3, $4,
        $5, $6, $7, $8,
        $9, $10, $11,
        $12, $13, $14,
        $15, $16,
        $17, $18,
        $19, $20, $21
      )`,
      [
        'Available for High-Impact Projects',
        'Building Professional Websites & Scalable Mobile App',
        'I help ambitious technology companies build production-grade web applications, robust APIs, and high-performance databases that scale smoothly to millions of requests.',
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80',
        'View My Services',
        '/services.html',
        'Get In Touch',
        '/contact.html',
        'Engineering precision meets modern product craftsmanship',
        'With over 8 years of experience leading software development teams and designing enterprise cloud architectures, I specialize in turning complex domain challenges into elegant, high-throughput systems. Every project is engineered with strict type safety, defensive programming, automated CI/CD pipelines, and clean user-centric interfaces.',
        'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=800&q=80',
        '8+ Years',
        '120+ Projects',
        '99.4% SLA',
        'Specialized Engineering Services',
        'Custom software solutions engineered to empower your business operations.',
        'Featured Technical Insights',
        'Articles on distributed systems, performance tuning, and full-stack software development.',
        'Ready to build your next breakthrough product?',
        'Whether you need a complete architectural overhaul, custom API development, or performance optimization, let us discuss your goals.',
        'Start a Conversation'
      ]
    );
    console.log('🏠 Homepage CMS content initialized.');
  }

  console.log('✅ Seeding complete!');
}

if (require.main === module) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('❌ Seeding failed:', err);
      process.exit(1);
    });
}

module.exports = seedDatabase;
