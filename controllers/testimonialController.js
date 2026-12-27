const validator = require('validator');
const db = require('../config/database');

async function getApprovedTestimonials(req, res, next) {
  try {
    const result = await db.query(
      `SELECT id, author_name, author_role, company, content, photo_url, created_at
       FROM testimonials WHERE status='approved' ORDER BY display_order ASC, created_at DESC`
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
    const result = await db.query('SELECT * FROM testimonials ORDER BY display_order ASC, created_at DESC');
    res.json({ success: true, data: result.rows });
  } catch (err) {
    next(err);
  }
}

function validateAdminTestimonial(body) {
  const name = typeof body.author_name === 'string' ? body.author_name.trim() : '';
  const email = typeof body.author_email === 'string' ? body.author_email.trim().toLowerCase() : '';
  const content = typeof body.content === 'string' ? body.content.trim() : '';
  const status = body.status || 'pending';
  const displayOrder = Number(body.display_order ?? 0);
  if (name.length < 2 || name.length > 100 || !validator.isEmail(email)
    || content.length < 10 || content.length > 2000) {
    return { error: 'Provide a name, valid email, and testimonial between 10 and 2,000 characters.' };
  }
  if (!['pending', 'approved', 'rejected'].includes(status)) {
    return { error: 'Invalid testimonial visibility status.' };
  }
  if (!Number.isSafeInteger(displayOrder) || displayOrder < 0 || displayOrder > 1000000) {
    return { error: 'Display order must be a whole number between 0 and 1,000,000.' };
  }

  const photoUrl = typeof body.photo_url === 'string' ? body.photo_url.trim() : '';
  if (photoUrl) {
    try {
      const parsed = new URL(photoUrl);
      if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('Invalid protocol');
    } catch {
      return { error: 'Profile image must be a valid HTTP or HTTPS URL.' };
    }
  }

  return {
    value: {
      name,
      email,
      role: typeof body.author_role === 'string' ? body.author_role.trim().slice(0, 150) : '',
      company: typeof body.company === 'string' ? body.company.trim().slice(0, 150) : '',
      content,
      photoUrl: photoUrl || null,
      status,
      displayOrder
    }
  };
}

async function createAdminTestimonial(req, res, next) {
  try {
    const validation = validateAdminTestimonial(req.body);
    if (validation.error) return res.status(400).json({ success: false, message: validation.error });
    const item = validation.value;
    const result = await db.query(
      `INSERT INTO testimonials
       (author_name, author_email, author_role, company, content, photo_url, status, display_order)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
      [item.name, item.email, item.role, item.company, item.content, item.photoUrl, item.status, item.displayOrder]
    );
    res.status(201).json({ success: true, message: 'Testimonial created.', id: result.rows[0]?.id || result.lastInsertRowid });
  } catch (err) {
    next(err);
  }
}

async function updateAdminTestimonial(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1) {
      return res.status(400).json({ success: false, message: 'Invalid testimonial ID.' });
    }
    const validation = validateAdminTestimonial(req.body);
    if (validation.error) return res.status(400).json({ success: false, message: validation.error });
    const item = validation.value;
    const result = await db.query(
      `UPDATE testimonials
       SET author_name=$1, author_email=$2, author_role=$3, company=$4, content=$5,
           photo_url=$6, status=$7, display_order=$8
       WHERE id=$9 RETURNING id`,
      [item.name, item.email, item.role, item.company, item.content, item.photoUrl, item.status, item.displayOrder, id]
    );
    if (!result.rowCount) return res.status(404).json({ success: false, message: 'Testimonial not found.' });
    res.json({ success: true, message: 'Testimonial saved.' });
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
  createAdminTestimonial,
  updateAdminTestimonial,
  updateTestimonialStatus,
  deleteTestimonial
};
