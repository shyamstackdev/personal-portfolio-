const validator = require('validator');
const db = require('../config/database');

// POST /api/contact (Public)
async function submitContactMessage(req, res, next) {
  try {
    const { name, email, phone, subject, message } = req.body;

    if (!name || !email || !subject || !message) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, subject, and message are required fields.'
      });
    }

    if (!validator.isEmail(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.'
      });
    }

    const trimmedName = name.trim();
    const trimmedSubject = subject.trim();
    const trimmedMessage = message.trim();
    const trimmedPhone = phone ? phone.trim() : null;

    if (trimmedName.length < 2 || trimmedName.length > 100) {
      return res.status(400).json({
        success: false,
        message: 'Name must be between 2 and 100 characters.'
      });
    }

    if (trimmedSubject.length < 3 || trimmedSubject.length > 200) {
      return res.status(400).json({
        success: false,
        message: 'Subject must be between 3 and 200 characters.'
      });
    }

    if (trimmedMessage.length < 5 || trimmedMessage.length > 5000) {
      return res.status(400).json({
        success: false,
        message: 'Message must be between 5 and 5000 characters.'
      });
    }

    const insertResult = await db.query(
      `INSERT INTO contact_messages (name, email, phone, subject, message, is_read)
       VALUES ($1, $2, $3, $4, $5, 0) RETURNING id`,
      [trimmedName, email.toLowerCase().trim(), trimmedPhone, trimmedSubject, trimmedMessage]
    );

    res.status(201).json({
      success: true,
      message: 'Thank you for reaching out! Your message has been received. I will respond to you shortly.',
      id: insertResult.rows[0]?.id || insertResult.lastInsertRowid
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/admin/messages (Admin)
async function getAdminMessages(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 15));
    const offset = (page - 1) * limit;
    const filter = req.query.filter; // 'all', 'read', 'unread'
    const search = req.query.search ? req.query.search.trim() : null;

    let queryText = `
      SELECT id, name, email, phone, subject, message, is_read, created_at
      FROM contact_messages
    `;

    const whereClauses = [];
    const params = [];
    let paramIndex = 1;

    if (filter === 'read') {
      whereClauses.push('(is_read = 1 OR is_read = true)');
    } else if (filter === 'unread') {
      whereClauses.push('(is_read = 0 OR is_read = false)');
    }

    if (search) {
      whereClauses.push(`(name ILIKE $${paramIndex} OR email ILIKE $${paramIndex} OR subject ILIKE $${paramIndex} OR message ILIKE $${paramIndex})`);
      params.push(`%${search}%`);
      paramIndex++;
    }

    if (whereClauses.length > 0) {
      queryText += ' WHERE ' + whereClauses.join(' AND ');
    }

    queryText += ` ORDER BY created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limit, offset);

    const messagesResult = await db.query(queryText, params);

    // Count total
    let countQuery = 'SELECT COUNT(*) AS total FROM contact_messages';
    if (whereClauses.length > 0) {
      countQuery += ' WHERE ' + whereClauses.join(' AND ');
    }
    const countResult = await db.query(countQuery, params.slice(0, paramIndex - 1));
    const total = parseInt(countResult.rows[0].total, 10);

    // Unread count
    const unreadResult = await db.query('SELECT COUNT(*) AS unread FROM contact_messages WHERE is_read = 0 OR is_read = false');
    const unread = parseInt(unreadResult.rows[0].unread, 10);

    res.json({
      success: true,
      data: messagesResult.rows.map(m => ({
        ...m,
        is_read: Boolean(m.is_read)
      })),
      counts: {
        total,
        unread,
        read: total - unread
      },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/admin/messages/:id (Admin single message)
async function getMessageById(req, res, next) {
  try {
    const { id } = req.params;
    const result = await db.query('SELECT * FROM contact_messages WHERE id = $1', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Message not found' });
    }

    // Automatically mark as read when opened
    await db.query('UPDATE contact_messages SET is_read = 1 WHERE id = $1', [id]);

    const msg = result.rows[0];
    res.json({
      success: true,
      data: {
        ...msg,
        is_read: true
      }
    });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/admin/messages/:id/read-status
async function toggleReadStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { is_read } = req.body;

    const readVal = is_read ? 1 : 0;
    const result = await db.query('UPDATE contact_messages SET is_read = $1 WHERE id = $2 RETURNING id', [readVal, id]);

    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Message not found' });
    }

    res.json({
      success: true,
      message: `Message marked as ${readVal ? 'read' : 'unread'}.`
    });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/admin/messages/:id
async function deleteMessage(req, res, next) {
  try {
    const { id } = req.params;
    const result = await db.query('DELETE FROM contact_messages WHERE id = $1', [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Message not found' });
    }
    res.json({
      success: true,
      message: 'Message deleted successfully'
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  submitContactMessage,
  getAdminMessages,
  getMessageById,
  toggleReadStatus,
  deleteMessage
};
