const express = require('express');
const path = require('path');
const fs = require('fs');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
require('dotenv').config();

const db = require('./config/database');
const errorHandler = require('./middleware/errorHandler');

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

const app = express();
const PORT = process.env.PORT || 3000;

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

// Static directories
app.use('/uploads', express.static(uploadDir));
app.use('/admin', express.static(path.join(__dirname, 'admin')));
app.use(express.static(path.join(__dirname, 'public')));

// Dynamic SEO and Social Meta Injection for Blog Sharing
app.get('/blog/:slug', async (req, res, next) => {
  try {
    const { slug } = req.params;
    const blogResult = await db.query(
      'SELECT title, excerpt, featured_image, seo_title, seo_description FROM blogs WHERE slug = $1 AND status = $2',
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
      const fullUrl = `${req.protocol}://${req.get('host')}/blog/${slug}`;

      // Inject SEO & OpenGraph tags
      html = html.replace(/<title>.*?<\/title>/i, `<title>${escapeHtml(pageTitle)} | Portfolio CMS</title>`);
      html = html.replace(
        /<!-- DYNAMIC_SEO_TAGS -->/i,
        `
        <meta name="description" content="${escapeHtml(pageDesc)}">
        <!-- Open Graph / Facebook -->
        <meta property="og:type" content="article">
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

// Register API Routes
app.use('/api/auth', authRoutes);
app.use('/api/blogs', blogRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/admin/dashboard', dashboardRoutes);
app.use('/api/upload', uploadRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    database: db.getDbType(),
    timestamp: new Date()
  });
});

// Centralized error handler
app.use(errorHandler);

// Start server and initialize database
async function startServer() {
  try {
    const dbType = await db.initializeDatabase();
    console.log(`🗄️ Database initialized using engine: [${dbType.toUpperCase()}]`);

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
