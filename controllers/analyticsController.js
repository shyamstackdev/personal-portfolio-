const db = require('../config/database');
const crypto = require('node:crypto');

const allowedEvents = new Set(['project_open', 'resume_download', 'contact_submit', 'booking_click']);
const allowedPages = new Set([
  '/', '/index.html', '/about.html', '/projects.html', '/services.html',
  '/testimonials.html', '/album.html', '/contact.html', '/articles'
]);

const countryNames = new Intl.DisplayNames(['en'], { type: 'region' });

function getCountryCode(req) {
  const country = req.get('x-vercel-ip-country')
    || req.get('cf-ipcountry')
    || req.get('cloudfront-viewer-country');
  if (typeof country !== 'string' || !/^[a-z]{2}$/i.test(country)) return null;
  const normalized = country.toUpperCase();
  return normalized === 'XX' ? null : normalized;
}

function getPeriodStart(period, now = new Date()) {
  if (period === 'all') return null;
  if (period === 'today') {
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  }
  if (period === 'year') return new Date(Date.UTC(now.getUTCFullYear(), 0, 1));

  const days = { '7d': 7, '30d': 30, '90d': 90 }[period];
  if (!days) return undefined;
  return new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
}

async function recordVisit(req, res) {
  const suppliedVisitorId = req.body?.visitor_id;
  if (suppliedVisitorId !== undefined
    && (typeof suppliedVisitorId !== 'string' || !/^[a-f0-9]{64}$/i.test(suppliedVisitorId))) {
    return res.status(400).json({ success: false, message: 'Invalid visitor identifier.' });
  }

  const visitorId = suppliedVisitorId || crypto.randomBytes(32).toString('hex');
  const visitorKey = crypto.createHash('sha256').update(visitorId.toLowerCase()).digest('hex');
  const visitId = crypto.randomUUID();

  try {
    await db.query(
      `INSERT INTO portfolio_visits (visit_id, visitor_key, country_code, created_at)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (visit_id) DO NOTHING`,
      [visitId, visitorKey, getCountryCode(req), new Date()]
    );
    return res.status(202).json({ success: true, data: { visitor_id: visitorId } });
  } catch (error) {
    console.error('Visitor analytics persistence failed:', error.code || error.name);
    return res.status(503).json({
      success: false,
      message: 'Visitor analytics is temporarily unavailable.'
    });
  }
}

async function getVisitorSummary(req, res, next) {
  res.set('Cache-Control', 'no-store');
  const period = typeof req.query.period === 'string' ? req.query.period : '30d';
  const start = getPeriodStart(period);
  if (start === undefined) {
    return res.status(400).json({ success: false, message: 'Invalid visitor analytics period.' });
  }

  const where = start ? 'WHERE created_at >= $1' : '';
  const params = start ? [start] : [];

  try {
    const [totals, countries] = await Promise.all([
      db.query(
        `SELECT COUNT(*) AS total_visitors,
                COUNT(DISTINCT visitor_key) AS unique_visitors,
                COUNT(DISTINCT country_code) AS countries_reached
         FROM portfolio_visits ${where}`,
        params
      ),
      db.query(
        `SELECT country_code, COUNT(*) AS visitors
         FROM portfolio_visits ${where}
         GROUP BY country_code
         ORDER BY COUNT(*) DESC, country_code ASC`,
        params
      )
    ]);

    const totalVisitors = Number(totals.rows[0].total_visitors);
    const countryRows = countries.rows.map(row => {
      const countryCode = row.country_code?.trim() || null;
      return {
        country_code: countryCode,
        name: countryCode ? countryNames.of(countryCode) || countryCode : 'Undetected',
        visitors: Number(row.visitors),
        percentage: totalVisitors ? Number((Number(row.visitors) * 100 / totalVisitors).toFixed(1)) : 0
      };
    });
    const topCountry = countryRows.find(country => country.country_code);

    return res.json({
      success: true,
      data: {
        period,
        total_visitors: totalVisitors,
        unique_visitors: Number(totals.rows[0].unique_visitors),
        countries_reached: Number(totals.rows[0].countries_reached),
        top_country: topCountry?.name || null,
        countries: countryRows,
        updated_at: new Date().toISOString()
      }
    });
  } catch (error) {
    return next(error);
  }
}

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

module.exports = { recordVisit, getVisitorSummary, recordEvent, getEventSummary };
