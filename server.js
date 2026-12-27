const express = require('express');
const path = require('path');
const fs = require('fs');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
require('dotenv').config();

const db = require('./config/database');
const errorHandler = require('./middleware/errorHandler');
const { authenticateAdmin } = require('./middleware/auth');
const ensureFeaturedProjectCaseStudies = require('./database/projectCaseStudies');

// Route imports
const authRoutes = require('./routes/authRoutes');
const blogRoutes = require('./routes/blogRoutes');
const commentRoutes = require('./routes/commentRoutes');
const serviceRoutes = require('./routes/serviceRoutes');
const contactRoutes = require('./routes/contactRoutes');
const settingsRoutes = require('./routes/settingsRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const adminRoutes = require('./routes/adminRoutes');
const projectRoutes = require('./routes/projectRoutes');
const testimonialRoutes = require('./routes/testimonialRoutes');
const albumRoutes = require('./routes/albumRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const aiRoutes = require('./routes/aiRoutes');
const userAuthRoutes = require('./routes/userAuthRoutes');
const conversationRoutes = require('./routes/conversationRoutes');
const userAssistantRoutes = require('./routes/userAssistantRoutes');
const legalRoutes = require('./routes/legalRoutes');
const ensureAiSchema = require('./database/aiSchema');
const ensureChatSchema = require('./database/chatSchema');
const ensureLegalSchema = require('./database/legalSchema');
const ensureHomepageStatisticsMigration = require('./database/cmsMigrations');
const ensureBlogPinningMigration = require('./database/blogMigrations');
const { ensurePageIntroductions } = require('./database/pageIntroductions');


const app = express();
const PORT = process.env.PORT || 3000;
app.set('trust proxy', process.env.VERCEL ? 1 : false);

// Security & Parsing Middlewares
app.use(
  helmet({
    contentSecurityPolicy: false, // Disabled for flexible CDN styles/scripts (Tailwind CDN, Lucide, FontAwesome)
    crossOriginEmbedderPolicy: false
  })
);
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser(process.env.COOKIE_SECRET || 'portfolio-secret'));

// Ensure uploads folder exists
const uploadDir = path.join(__dirname, 'public', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

app.get('/articles', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'blog.html'));
});

app.get('/chat', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'chat.html'));
});

app.get('/help', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'help.html'));
});

app.get('/now', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'now.html'));
});

app.get('/auth', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'auth.html'));
});

app.get('/privacy', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'privacy.html'));
});

app.get('/privacy-policy', (req, res) => {
  res.redirect(301, '/privacy');
});

app.get('/terms', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'terms.html'));
});

app.get('/terms-of-use', (req, res) => {
  res.redirect(301, '/terms');
});


app.get('/blog.html', (req, res) => {
  res.redirect(301, '/articles');
});

app.get('/blog-detail.html', (req, res) => {
  const slug = req.query.slug;
  res.redirect(301, typeof slug === 'string' && slug ? `/articles/${encodeURIComponent(slug)}` : '/articles');
});

app.get('/blog/:slug', (req, res) => {
  res.redirect(301, `/articles/${encodeURIComponent(req.params.slug)}`);
});

app.get('/robots.txt', (req, res) => {
  const origin = getPublicOrigin(req);
  res.type('text/plain').send(
    `User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\nSitemap: ${origin}/sitemap.xml\n`
  );
});

app.get('/sitemap.xml', async (req, res, next) => {
  try {
    const result = await db.query(
      "SELECT slug, updated_at FROM blogs WHERE status = 'published' ORDER BY updated_at DESC"
    );
    const pages = [
      '/', '/about.html', '/services.html', '/projects.html', '/testimonials.html',
      '/album.html', '/articles', '/contact.html', '/chat', '/help', '/now', '/privacy', '/terms',
      ...result.rows.map(blog => `/articles/${encodeURIComponent(blog.slug)}`)
    ];
    const urls = pages.map(page => (
      `<url><loc>${escapeXml(`${getPublicOrigin(req)}${page}`)}</loc></url>`
    )).join('');
    res.type('application/xml')
      .set('Cache-Control', 'public, max-age=3600')
      .send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`);
  } catch (error) {
    next(error);
  }
});

app.get('/', async (req, res, next) => {
  try {
    const settingsResult = await db.query(
      'SELECT site_name, tagline, contact_email, social_links, share_image_url FROM settings ORDER BY id ASC LIMIT 1'
    );
    const settings = settingsResult.rows[0] || {};
    const siteName = settings.site_name || 'Ghanashyam Budhathoki';
    const jobTitle = (settings.tagline || 'Full-Stack Software Engineer')
      .replace(/enginee+r/gi, 'Engineer');
    const description = `Official portfolio of ${siteName}, a ${jobTitle} building web applications, APIs, and scalable software with Node.js and PostgreSQL.`;
    const origin = getPublicOrigin(req);
    const canonicalUrl = `${origin}/`;
    const imageUrl = new URL(settings.share_image_url || '/favicon.jpg', origin).toString();
    let socialLinks = settings.social_links || {};
    if (typeof socialLinks === 'string') {
      try {
        socialLinks = JSON.parse(socialLinks);
      } catch {
        socialLinks = {};
      }
    }
    const profile = {
      '@context': 'https://schema.org',
      '@type': 'Person',
      '@id': `${canonicalUrl}#person`,
      name: siteName,
      jobTitle,
      description,
      image: imageUrl,
      url: canonicalUrl,
      mainEntityOfPage: { '@id': `${canonicalUrl}#webpage` },
      knowsAbout: [
        'Full-stack software engineering',
        'Web application development',
        'Mobile application development',
        'Node.js',
        'Flutter and Dart',
        'API engineering',
        'PostgreSQL and MySQL',
        'Firebase',
        'Cloud architecture'
      ],
      ...(settings.contact_email ? { email: settings.contact_email } : {}),
      sameAs: Object.values(socialLinks).filter(value => {
        if (typeof value !== 'string') return false;
        try {
          return new URL(value).protocol === 'https:';
        } catch {
          return false;
        }
      })
    };
    const website = {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      '@id': `${canonicalUrl}#website`,
      name: siteName,
      url: canonicalUrl,
      description,
      inLanguage: 'en',
      publisher: { '@id': profile['@id'] }
    };
    const profilePage = {
      '@context': 'https://schema.org',
      '@type': 'ProfilePage',
      '@id': `${canonicalUrl}#webpage`,
      name: `${siteName} | Full-Stack Software Engineer`,
      url: canonicalUrl,
      description,
      inLanguage: 'en',
      mainEntity: { '@id': profile['@id'] }
    };
    const structuredData = JSON.stringify([profile, website, profilePage]).replace(/</g, '\\u003c');
    const seoMetadata = `
      <link rel="canonical" href="${escapeHtml(canonicalUrl)}">
      <meta property="og:site_name" content="${escapeHtml(siteName)}">
      <meta property="og:title" content="${escapeHtml(`${siteName} | Full-Stack Software Engineer`)}">
      <meta property="og:description" content="${escapeHtml(description)}">
      <meta property="og:url" content="${escapeHtml(canonicalUrl)}">
      <meta property="og:image" content="${escapeHtml(imageUrl)}">
      <meta property="og:image:alt" content="${escapeHtml(`${siteName}, ${jobTitle}`)}">
      <meta property="profile:first_name" content="Ghanashyam">
      <meta property="profile:last_name" content="Budhathoki">
      <meta name="twitter:title" content="${escapeHtml(`${siteName} | Full-Stack Software Engineer`)}">
      <meta name="twitter:description" content="${escapeHtml(description)}">
      <meta name="twitter:image" content="${escapeHtml(imageUrl)}">
      <meta name="twitter:image:alt" content="${escapeHtml(`${siteName}, ${jobTitle}`)}">
    `;
    const html = fs.readFileSync(path.join(__dirname, 'public', 'index.html'), 'utf8')
      .replace(
        '<title>Ghanashyam Budhathoki | Full-Stack Software Engineer</title>',
        `<title>${escapeHtml(`${siteName} | Full-Stack Software Engineer`)}</title>`
      )
      .replace(
        /<meta name="description" content="[^"]*">/,
        `<meta name="description" content="${escapeHtml(description)}">`
      )
      .replace(/<link rel="canonical" href="[^"]*">/, '')
      .replace(
        /<meta property="og:(?:site_name|title|description|url|image)"[^>]*>\s*/g,
        ''
      )
      .replace(/<meta property="og:image:alt"[^>]*>\s*/g, '')
      .replace(/<meta property="profile:(?:first_name|last_name)"[^>]*>\s*/g, '')
      .replace(
        /<meta name="twitter:(?:title|description|image|image:alt)"[^>]*>\s*/g,
        ''
      )
      .replace(
        '</head>',
        `${seoMetadata}\n  </head>`
      )
      .replace('<!-- PROFILE_STRUCTURED_DATA -->', `<script type="application/ld+json">${structuredData}</script>`);
    res.type('html').send(html);
  } catch (error) {
    next(error);
  }
});

app.get('/projects.html', async (req, res, next) => {
  try {
    const result = await db.query(
      `SELECT id, title, description, image, tech_stack, live_url, github_url,
              problem_statement, solution, impact, architecture
       FROM projects
       WHERE is_published = true
       ORDER BY display_order ASC, id DESC`
    );
    const origin = getPublicOrigin(req);
    const projects = result.rows.map(project => {
      let techStack = [];
      try {
        techStack = Array.isArray(project.tech_stack) ? project.tech_stack : JSON.parse(project.tech_stack || '[]');
      } catch {
        techStack = [];
      }
      const description = [
        project.description,
        project.problem_statement,
        project.solution,
        project.impact,
        project.architecture
      ].filter(Boolean).join(' ').slice(0, 2000);
      let image = '';
      if (project.image) {
        try {
          const parsedImage = new URL(project.image, origin);
          if (parsedImage.protocol === 'https:' || parsedImage.origin === origin) image = parsedImage.href;
        } catch {
          image = '';
        }
      }
      return {
        '@type': 'CreativeWork',
        name: project.title,
        description,
        url: `${origin}/projects.html#project-${project.id}`,
        ...(image ? { image } : {}),
        ...(Array.isArray(techStack) && techStack.length
          ? { keywords: techStack.filter(value => typeof value === 'string').join(', ') }
          : {}),
        ...(project.live_url ? { sameAs: project.live_url } : {}),
        ...(project.github_url ? { codeRepository: project.github_url } : {})
      };
    });
    const structuredData = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'Selected software projects',
      itemListElement: projects.map((item, index) => ({ '@type': 'ListItem', position: index + 1, item }))
    }).replace(/</g, '\\u003c');
    const html = fs.readFileSync(path.join(__dirname, 'public', 'projects.html'), 'utf8')
      .replace('<!-- PROJECTS_STRUCTURED_DATA -->', `<script type="application/ld+json">${structuredData}</script>`);
    res.type('html')
      .set('Cache-Control', 'public, max-age=300')
      .send(html);
  } catch (error) {
    next(error);
  }
});

// Static directories
app.use('/uploads', express.static(uploadDir));
app.get('/admin/messages.html', protectAdminDocument, (req, res) => {
  res.sendFile(path.join(__dirname, 'admin', 'messages.html'));
});
app.get('/admin/comments.html', protectAdminDocument, (req, res) => {
  res.sendFile(path.join(__dirname, 'admin', 'comments.html'));
});
app.use('/admin', express.static(path.join(__dirname, 'admin')));
app.use(express.static(path.join(__dirname, 'public')));

function protectAdminDocument(req, res, next) {
  if (!req.cookies?.admin_token && !req.headers.authorization?.startsWith('Bearer ')) {
    return res.redirect('/admin/login.html');
  }
  return authenticateAdmin(req, res, next);
}

// Dynamic SEO and social metadata for article sharing
app.get('/articles/:slug', async (req, res, next) => {
  try {
    const { slug } = req.params;
    const blogResult = await db.query(
      'SELECT title, excerpt, featured_image, author_name, seo_title, seo_description FROM blogs WHERE slug = $1 AND status = $2',
      [slug, 'published']
    );

    const templatePath = path.join(__dirname, 'public', 'blog-detail.html');
    if (!fs.existsSync(templatePath)) {
      return res.redirect(`/blog-detail.html?slug=${slug}`);
    }

    let html = fs.readFileSync(templatePath, 'utf8');

    if (blogResult.rows.length > 0) {
      const blog = blogResult.rows[0];
      const pageTitle = blog.seo_title || blog.title;
      const pageDesc = blog.seo_description || blog.excerpt || '';
      const pageImage = blog.featured_image || '';
      const forwardedProtocol = req.get('x-forwarded-proto')?.split(',')[0].trim();
      const protocol = forwardedProtocol === 'https' ? 'https' : req.protocol;
      const fullUrl = `${protocol}://${req.get('host')}/articles/${encodeURIComponent(slug)}`;

      // Inject SEO & OpenGraph tags
      html = html.replace(/<title>.*?<\/title>/i, `<title>${escapeHtml(pageTitle)}</title>`);
      html = html.replace('<!-- DYNAMIC_ARTICLE_TITLE -->', escapeHtml(blog.title));
      html = html.replace('<!-- DYNAMIC_ARTICLE_EXCERPT -->', escapeHtml(blog.excerpt || ''));
      html = html.replace('DYNAMIC_FEATURED_IMAGE_VISIBILITY', pageImage ? '' : 'hidden');
      html = html.replace(
        '<!-- DYNAMIC_FEATURED_IMAGE -->',
        pageImage
          ? `<img id="blog-featured-image" src="${escapeHtml(pageImage)}" alt="${escapeHtml(blog.title)}" class="w-full max-h-[480px] object-cover">`
          : ''
      );
      html = html.replace(
        /<!-- DYNAMIC_SEO_TAGS -->/i,
        `
        <meta name="description" content="${escapeHtml(pageDesc)}">
        <!-- Open Graph / Facebook -->
        <meta property="og:type" content="article">
        <meta property="og:site_name" content="Ghanashyam Budhathoki">
        <meta property="article:author" content="Ghanashyam Budhathoki">
        <meta property="og:url" content="${fullUrl}">
        <meta property="og:title" content="${escapeHtml(pageTitle)}">
        <meta property="og:description" content="${escapeHtml(pageDesc)}">
        <meta property="og:image" content="${escapeHtml(pageImage)}">
        <!-- Twitter / X -->
        <meta property="twitter:card" content="summary_large_image">
        <meta property="twitter:url" content="${fullUrl}">
        <meta property="twitter:title" content="${escapeHtml(pageTitle)}">
        <meta property="twitter:description" content="${escapeHtml(pageDesc)}">
        <meta property="twitter:image" content="${escapeHtml(pageImage)}">
        <link rel="canonical" href="${fullUrl}">
        `
      );
    }

    res.send(html);
  } catch (err) {
    next(err);
  }
});

// Helper to escape HTML attributes
function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function getPublicOrigin(req) {
  const configuredUrl = process.env.PUBLIC_SITE_URL || process.env.SITE_URL;
  if (configuredUrl) {
    try {
      const parsed = new URL(configuredUrl);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.origin;
    } catch {
      console.warn('Ignoring invalid PUBLIC_SITE_URL/SITE_URL setting.');
    }
  }
  const forwardedProtocol = req.get('x-forwarded-proto')?.split(',')[0].trim();
  const protocol = forwardedProtocol === 'https' ? 'https' : req.protocol;
  return `${protocol}://${req.get('host')}`;
}

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// Register API Routes
app.use('/api/auth', authRoutes);
app.use('/api/user/auth', userAuthRoutes);
app.use('/api/user/conversations', conversationRoutes);
app.use('/api/user/assistant', userAssistantRoutes);
app.use('/api/blogs', blogRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/testimonials', testimonialRoutes);
app.use('/api/album', albumRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/legal', legalRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/admin/dashboard', dashboardRoutes);
app.use('/api/upload', uploadRoutes);

// ============================================================
// Guest AI Chat Endpoint — no auth required, rate-limited
// ============================================================
const { aiChatLimiter } = require('./middleware/rateLimiter');
const aiController = require('./controllers/aiAssistantController');

app.post('/api/guest/chat', aiChatLimiter, async (req, res) => {
  try {
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    const history = Array.isArray(req.body?.history) ? req.body.history : [];

    if (!message || message.length === 0) {
      return res.status(400).json({ success: false, message: 'Message is required.' });
    }
    if (message.length > 2000) {
      return res.status(400).json({ success: false, message: 'Message too long. Maximum 2000 characters.' });
    }

    // Sanitize history — only allow valid role/content pairs
    const cleanHistory = history
      .filter(m => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
      .slice(-6) // last 3 exchanges for context
      .map(m => ({ role: m.role, content: m.content.trim().slice(0, 1000) }));

    // Check if AI is configured
    if (!aiController.hasProviderKey()) {
      return res.status(503).json({
        success: false,
        message: 'The AI service is not configured. Please contact the site administrator.'
      });
    }

    // Stream the response as SSE
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    let accumulated = '';

    try {
      const result = await aiController.streamAnswerForChat({
        question: message,
        history: cleanHistory,
        language: req.body?.language,
        mode: req.body?.mode,
        webSearchEnabled: req.body?.web_search_enabled,
        onChunk: (delta) => {
          accumulated += delta;
          res.write(`data: ${JSON.stringify({ delta })}\n\n`);
          if (res.flush) res.flush();
        }
      });

      // Send final done event
      res.write(`data: ${JSON.stringify({
        done: true,
        answer: result.answer || accumulated,
        sources: result.sources || []
      })}\n\n`);

    } catch (aiErr) {
      console.error('Guest chat AI error:', aiErr.message);
      res.write(`data: ${JSON.stringify({
        error: true,
        message: 'The assistant could not generate a response right now. Please try again shortly.'
      })}\n\n`);
    }

    res.end();
  } catch (err) {
    console.error('Guest chat endpoint error:', err.message);
    if (!res.headersSent) {
      res.status(500).json({ success: false, message: 'Server error. Please try again.' });
    } else {
      res.end();
    }
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    database: db.getDbType(),
    timestamp: new Date()
  });
});

app.use((req, res, next) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ success: false, message: 'API endpoint not found.' });
  }
  res.status(404).sendFile(path.join(__dirname, 'public', '404.html'), err => {
    if (err) next(err);
  });
});

// Centralized error handler
app.use(errorHandler);

// Start server and initialize database
async function startServer() {
  try {
    const dbType = await db.initializeDatabase();
    console.log(`🗄️ Database initialized using engine: [${dbType.toUpperCase()}]`);
    await ensureAiSchema();
    await ensureChatSchema();
    await ensureLegalSchema();
    await ensureFeaturedProjectCaseStudies();
    await ensureHomepageStatisticsMigration();
    await ensureBlogPinningMigration();
    await ensurePageIntroductions();
    // Auto-seed if database is empty
    const userCheck = await db.query('SELECT COUNT(*) as count FROM users');
    if (parseInt(userCheck.rows[0].count, 10) === 0) {
      console.log('🔄 First run detected. Running automated database seed...');
      const seedDatabase = require('./database/seed');
      await seedDatabase();
    }

    const server = app.listen(PORT, () => {
      console.log(`
======================================================
🚀 Portfolio CMS Server running successfully!
📍 Website URL:     http://localhost:${PORT}
🔐 Admin Panel:     http://localhost:${PORT}/admin
📊 Database Engine: ${dbType.toUpperCase()}
======================================================
      `);
    });

    return server;
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = { app, startServer };
