const validator = require('validator');
const db = require('../config/database');

async function getApprovedTestimonials(req, res, next) {
  try {
    const result = await db.query(
      `SELECT id, author_name, author_role, company, content, photo_url, created_at
       FROM testimonials WHERE status='approved' ORDER BY created_at DESC`
    );
    res.json({ success: true, data: result.rows });
  } catch (err) {
    next(err);
  }
}

async function submitTestimonial(req, res, next) {
  try {
    const { author_name, author_email, author_role, company, content, photo_url } = req.body;
    const name = typeof author_name === 'string' ? author_name.trim() : '';
    const message = typeof content === 'string' ? content.trim() : '';
    if (name.length < 2 || name.length > 100 || message.length < 10 || message.length > 2000) {
      return res.status(400).json({ success: false, message: 'Name must be 2–100 characters and testimonial 10–2,000 characters.' });
    }
    if (typeof author_email !== 'string' || !validator.isEmail(author_email)) {
      return res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
    }
    const role = typeof author_role === 'string' ? author_role.trim().slice(0, 150) : '';
    const organization = typeof company === 'string' ? company.trim().slice(0, 150) : '';
    let photo = null;
    if (typeof photo_url === 'string' && photo_url.trim()) {
      try {
        const parsed = new URL(photo_url.trim());
        if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('Invalid protocol');
        photo = parsed.href.slice(0, 500);
      } catch {
        return res.status(400).json({ success: false, message: 'Photo URL must be a valid HTTP or HTTPS URL.' });
      }
    }
    const result = await db.query(
      `INSERT INTO testimonials (author_name, author_email, author_role, company, content, photo_url, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'pending') RETURNING id`,
      [name, author_email.toLowerCase().trim(), role, organization, message, photo]
    );
    res.status(201).json({
      success: true,
      message: 'Thank you. Your testimonial is waiting for admin approval.',
      testimonial_id: result.rows[0]?.id || result.lastInsertRowid
    });
  } catch (err) {
    next(err);
  }
}

async function getAdminTestimonials(req, res, next) {
  try {
    const result = await db.query('SELECT * FROM testimonials ORDER BY created_at DESC');
    res.json({ success: true, data: result.rows });
  } catch (err) {
    next(err);
  }
}

async function updateTestimonialStatus(req, res, next) {
  try {
    const { status } = req.body;
    if (!['pending', 'approved', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid testimonial status.' });
    }
    const result = await db.query('UPDATE testimonials SET status=$1 WHERE id=$2 RETURNING id', [status, req.params.id]);
    if (!result.rowCount) return res.status(404).json({ success: false, message: 'Testimonial not found.' });
    res.json({ success: true, message: `Testimonial ${status}.` });
  } catch (err) {
    next(err);
  }
}

async function deleteTestimonial(req, res, next) {
  try {
    const result = await db.query('DELETE FROM testimonials WHERE id=$1 RETURNING id', [req.params.id]);
    if (!result.rowCount) return res.status(404).json({ success: false, message: 'Testimonial not found.' });
    res.json({ success: true, message: 'Testimonial deleted.' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getApprovedTestimonials,
  submitTestimonial,
  getAdminTestimonials,
  updateTestimonialStatus,
  deleteTestimonial
};
