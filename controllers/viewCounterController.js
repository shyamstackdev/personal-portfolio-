const crypto = require('crypto');
const db = require('../config/database');

/**
 * Increment blog view with strict anti-cheat duplicate protection
 * POST /api/blogs/:id/view
 */
async function incrementBlogView(req, res, next) {
  try {
    const { id } = req.params;

    // 1. Verify blog exists and is published
    const blogResult = await db.query(
      'SELECT id, view_count, status FROM blogs WHERE id = $1 OR slug = $1',
      [id]
    );

    if (blogResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Blog not found.'
      });
    }

    const blog = blogResult.rows[0];
    if (blog.status !== 'published') {
      return res.status(400).json({
        success: false,
        message: 'Views can only be counted on published blogs.'
      });
    }

    // 2. Compute visitor fingerprint
    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || req.ip || '127.0.0.1';
    const userAgent = req.headers['user-agent'] || 'unknown';
    
    // Check if visitor has a unique visitor cookie
    // Compute deterministic visitor fingerprint (IP + User Agent) to prevent refresh spamming
    const rawFingerprint = `${ip}-${userAgent}`;
    const visitorHash = crypto
      .createHash('sha256')
      .update(rawFingerprint)
      .digest('hex');

    // 3. Duplicate protection: Check if this visitor viewed this blog within the last 3 hours
    const recentViewResult = await db.query(
      `SELECT id FROM view_tracking 
       WHERE blog_id = $1 
         AND visitor_hash = $2 
         AND created_at > NOW() - INTERVAL '3 hours'`,
      [blog.id, visitorHash]
    );

    if (recentViewResult.rows.length > 0) {
      // Duplicate view within cooldown window: do NOT increment, return existing count
      return res.json({
        success: true,
        counted: false,
        view_count: blog.view_count,
        message: 'View already recorded within cool-down window.'
      });
    }

    // 4. Fresh genuine view: Record in view_tracking & increment blog view_count atomically
    await db.query(
      `INSERT INTO view_tracking (blog_id, visitor_hash, ip_address, user_agent)
       VALUES ($1, $2, $3, $4)`,
      [blog.id, visitorHash, String(ip).slice(0, 50), userAgent]
    );

    const updateResult = await db.query(
      `UPDATE blogs 
       SET view_count = view_count + 1 
       WHERE id = $1 
       RETURNING view_count`,
      [blog.id]
    );

    const newViewCount = updateResult.rows[0]?.view_count ?? (blog.view_count + 1);

    return res.json({
      success: true,
      counted: true,
      view_count: newViewCount,
      message: 'View counted successfully.'
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  incrementBlogView
};
