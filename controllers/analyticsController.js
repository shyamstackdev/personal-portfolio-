const db = require('../config/database');

const allowedEvents = new Set(['project_open', 'resume_download', 'contact_submit', 'booking_click']);
const allowedPages = new Set([
  '/', '/index.html', '/about.html', '/projects.html', '/services.html',
  '/testimonials.html', '/album.html', '/contact.html', '/articles'
]);

async function recordEvent(req, res, next) {
  const eventType = req.body?.event_type;
  const pagePath = req.body?.page_path;
  if (!allowedEvents.has(eventType) || !allowedPages.has(pagePath)) {
    return res.status(400).json({ success: false, message: 'Invalid analytics event.' });
  }

  try {
    await db.query(
      `DELETE FROM portfolio_events
       WHERE created_at < NOW() - INTERVAL '720 hours'`
    );
    await db.query(
      'INSERT INTO portfolio_events (event_type, page_path) VALUES ($1, $2)',
      [eventType, pagePath]
    );
    res.status(202).json({ success: true });
  } catch (error) {
    next(error);
  }
}

async function getEventSummary(req, res, next) {
  try {
    const result = await db.query(
      `SELECT event_type, COUNT(*) AS total
       FROM portfolio_events
       WHERE created_at >= NOW() - INTERVAL '720 hours'
       GROUP BY event_type`
    );
    const totals = Object.fromEntries(result.rows.map(row => [row.event_type, Number(row.total)]));
    res.json({
      success: true,
      data: {
        days: 30,
        project_opens: totals.project_open || 0,
        resume_downloads: totals.resume_download || 0,
        contact_submissions: totals.contact_submit || 0,
        booking_clicks: totals.booking_click || 0
      }
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { recordEvent, getEventSummary };
