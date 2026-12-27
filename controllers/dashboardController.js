const db = require('../config/database');

// GET /api/admin/dashboard
async function getDashboardStats(req, res, next) {
  try {
    // 1. KPI Counts
    const blogsStats = await db.query(`
      SELECT 
        COUNT(*) AS total_blogs,
        COUNT(CASE WHEN status = 'published' THEN 1 END) AS published_blogs,
        COUNT(CASE WHEN status = 'draft' THEN 1 END) AS draft_blogs,
        COALESCE(SUM(view_count), 0) AS total_views
      FROM blogs
    `);

    const commentsStats = await db.query(`
      SELECT 
        COUNT(*) AS total_comments,
        COUNT(CASE WHEN status = 'pending' THEN 1 END) AS pending_comments,
        COUNT(CASE WHEN status = 'approved' THEN 1 END) AS approved_comments
      FROM comments
    `);

    const servicesStats = await db.query(`
      SELECT COUNT(*) AS total_services,
              COUNT(CASE WHEN is_active = true THEN 1 END) AS active_services
      FROM services
    `);

    const projectsStats = await db.query(`
      SELECT COUNT(*) AS total_projects,
             COUNT(CASE WHEN is_published = true THEN 1 END) AS published_projects
      FROM projects
    `);

    const messagesStats = await db.query(`
      SELECT 
        COUNT(*) AS total_messages,
        COUNT(CASE WHEN is_read = false THEN 1 END) AS unread_messages
      FROM contact_messages
    `);

    // 2. Recent Blogs (latest 5)
    const recentBlogs = await db.query(`
      SELECT 
        b.id, b.title, b.slug, b.status, b.view_count, b.created_at, b.published_at,
        c.name AS category_name,
        (SELECT COUNT(*) FROM comments cm WHERE cm.blog_id = b.id) AS comment_count
      FROM blogs b
      LEFT JOIN categories c ON b.category_id = c.id
      ORDER BY b.created_at DESC
      LIMIT 5
    `);

    // 3. Most Viewed Blogs (top 5 by real view_count)
    const topBlogs = await db.query(`
      SELECT 
        b.id, b.title, b.slug, b.view_count, b.status,
        c.name AS category_name,
        (SELECT COUNT(*) FROM comments cm WHERE cm.blog_id = b.id AND cm.status = 'approved') AS approved_comments
      FROM blogs b
      LEFT JOIN categories c ON b.category_id = c.id
      ORDER BY b.view_count DESC, b.created_at DESC
      LIMIT 5
    `);

    // 4. Recent Comments (latest 5)
    const recentComments = await db.query(`
      SELECT 
        c.id, c.author_name, c.comment_text, c.status, c.created_at,
        b.title AS blog_title, b.slug AS blog_slug
      FROM comments c
      LEFT JOIN blogs b ON c.blog_id = b.id
      ORDER BY c.created_at DESC
      LIMIT 5
    `);

    // 5. Recent Contact Messages (latest 5)
    const recentMessages = await db.query(`
      SELECT id, name, email, subject, message, is_read, created_at
      FROM contact_messages
      ORDER BY created_at DESC
      LIMIT 5
    `);

    const bStat = blogsStats.rows[0];
    const cStat = commentsStats.rows[0];
    const sStat = servicesStats.rows[0];
    const pStat = projectsStats.rows[0];
    const mStat = messagesStats.rows[0];

    res.json({
      success: true,
      stats: {
        total_blogs: parseInt(bStat.total_blogs, 10),
        published_blogs: parseInt(bStat.published_blogs, 10),
        draft_blogs: parseInt(bStat.draft_blogs, 10),
        total_views: parseInt(bStat.total_views, 10),
        total_comments: parseInt(cStat.total_comments, 10),
        pending_comments: parseInt(cStat.pending_comments, 10),
        approved_comments: parseInt(cStat.approved_comments, 10),
        total_services: parseInt(sStat.total_services, 10),
        active_services: parseInt(sStat.active_services, 10),
        total_projects: parseInt(pStat.total_projects, 10),
        published_projects: parseInt(pStat.published_projects, 10),
        total_messages: parseInt(mStat.total_messages, 10),
        unread_messages: parseInt(mStat.unread_messages, 10)
      },
      recent_blogs: recentBlogs.rows,
      top_blogs: topBlogs.rows,
      recent_comments: recentComments.rows,
      recent_messages: recentMessages.rows.map(m => ({
        ...m,
        is_read: Boolean(m.is_read)
      }))
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getDashboardStats
};
