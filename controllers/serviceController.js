const db = require('../config/database');

// GET /api/services (Public)
async function getActiveServices(req, res, next) {
  try {
    const result = await db.query(`
      SELECT id, title, short_description, long_description, icon, image, features, cta_text, cta_url, display_order
      FROM services
      WHERE is_active = 1 OR is_active = true
      ORDER BY display_order ASC, id ASC
    `);

    // Parse features if stored as JSON string
    const formatted = result.rows.map(item => {
      let parsedFeatures = [];
      if (typeof item.features === 'string') {
        try {
          parsedFeatures = JSON.parse(item.features);
        } catch {
          parsedFeatures = item.features.split('\n').filter(Boolean);
        }
      } else if (Array.isArray(item.features)) {
        parsedFeatures = item.features;
      }
      return {
        ...item,
        features: parsedFeatures
      };
    });

    res.json({
      success: true,
      data: formatted
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/admin/services (Admin)
async function getAdminServices(req, res, next) {
  try {
    const result = await db.query(`
      SELECT id, title, short_description, long_description, icon, image, features, cta_text, cta_url, display_order, is_active, created_at
      FROM services
      ORDER BY display_order ASC, id ASC
    `);

    const formatted = result.rows.map(item => {
      let parsedFeatures = [];
      if (typeof item.features === 'string') {
        try {
          parsedFeatures = JSON.parse(item.features);
        } catch {
          parsedFeatures = item.features.split('\n').filter(Boolean);
        }
      } else if (Array.isArray(item.features)) {
        parsedFeatures = item.features;
      }
      return {
        ...item,
        is_active: Boolean(item.is_active),
        features: parsedFeatures
      };
    });

    res.json({
      success: true,
      data: formatted
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/admin/services/:id
async function getServiceById(req, res, next) {
  try {
    const { id } = req.params;
    const result = await db.query('SELECT * FROM services WHERE id = $1', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Service not found' });
    }
    const item = result.rows[0];
    let parsedFeatures = [];
    if (typeof item.features === 'string') {
      try {
        parsedFeatures = JSON.parse(item.features);
      } catch {
        parsedFeatures = item.features.split('\n').filter(Boolean);
      }
    } else if (Array.isArray(item.features)) {
      parsedFeatures = item.features;
    }
    res.json({
      success: true,
      data: {
        ...item,
        is_active: Boolean(item.is_active),
        features: parsedFeatures
      }
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/admin/services
async function createService(req, res, next) {
  try {
    const {
      title,
      short_description,
      long_description,
      icon,
      image,
      features,
      cta_text,
      cta_url,
      display_order,
      is_active
    } = req.body;

    if (!title || !short_description) {
      return res.status(400).json({ success: false, message: 'Title and short description are required.' });
    }

    const featuresJson = Array.isArray(features) ? JSON.stringify(features) : (typeof features === 'string' ? features : JSON.stringify([]));

    const insertResult = await db.query(
      `INSERT INTO services (title, short_description, long_description, icon, image, features, cta_text, cta_url, display_order, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id`,
      [
        title.trim(),
        short_description.trim(),
        long_description || '',
        icon || 'code',
        image || null,
        featuresJson,
        cta_text || 'Get Started',
        cta_url || '/contact.html',
        display_order ? parseInt(display_order, 10) : 0,
        is_active !== undefined ? (is_active ? 1 : 0) : 1
      ]
    );

    res.status(201).json({
      success: true,
      message: 'Service created successfully',
      id: insertResult.rows[0]?.id || insertResult.lastInsertRowid
    });
  } catch (err) {
    next(err);
  }
}

// PUT /api/admin/services/:id
async function updateService(req, res, next) {
  try {
    const { id } = req.params;
    const {
      title,
      short_description,
      long_description,
      icon,
      image,
      features,
      cta_text,
      cta_url,
      display_order,
      is_active
    } = req.body;

    const existing = await db.query('SELECT id FROM services WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Service not found' });
    }

    const featuresJson = Array.isArray(features) ? JSON.stringify(features) : (typeof features === 'string' ? features : JSON.stringify([]));

    await db.query(
      `UPDATE services SET
        title = $1,
        short_description = $2,
        long_description = $3,
        icon = $4,
        image = $5,
        features = $6,
        cta_text = $7,
        cta_url = $8,
        display_order = $9,
        is_active = $10
       WHERE id = $11`,
      [
        title.trim(),
        short_description.trim(),
        long_description || '',
        icon || 'code',
        image || null,
        featuresJson,
        cta_text || 'Get Started',
        cta_url || '/contact.html',
        display_order !== undefined ? parseInt(display_order, 10) : 0,
        is_active !== undefined ? (is_active ? 1 : 0) : 1,
        id
      ]
    );

    res.json({
      success: true,
      message: 'Service updated successfully'
    });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/admin/services/:id
async function deleteService(req, res, next) {
  try {
    const { id } = req.params;
    const result = await db.query('DELETE FROM services WHERE id = $1', [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Service not found' });
    }
    res.json({
      success: true,
      message: 'Service deleted successfully'
    });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/admin/services/:id/toggle
async function toggleServiceStatus(req, res, next) {
  try {
    const { id } = req.params;
    const current = await db.query('SELECT is_active FROM services WHERE id = $1', [id]);
    if (current.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Service not found' });
    }
    const newStatus = current.rows[0].is_active ? 0 : 1;
    await db.query('UPDATE services SET is_active = $1 WHERE id = $2', [newStatus, id]);
    res.json({
      success: true,
      message: `Service is now ${newStatus ? 'active' : 'inactive'}`,
      is_active: Boolean(newStatus)
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getActiveServices,
  getAdminServices,
  getServiceById,
  createService,
  updateService,
  deleteService,
  toggleServiceStatus
};
