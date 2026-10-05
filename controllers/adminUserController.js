const db = require('../config/database');

function sendError(res, status, message) {
  return res.status(status).json({ success: false, message });
}

// GET /api/admin/users - list all public users with stats
async function listUsers(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, parseInt(req.query.limit) || 20);
    const offset = (page - 1) * limit;
    const search = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const status = req.query.status || '';
    const sortBy = ['created_at', 'last_login', 'last_activity', 'name', 'email'].includes(req.query.sort)
      ? req.query.sort : 'created_at';
    const sortDir = req.query.dir === 'asc' ? 'ASC' : 'DESC';

    let where = 'WHERE 1=1';
    const params = [];
    let pIdx = 1;

    if (search) {
      where += ` AND (u.name ILIKE $${pIdx} OR u.email ILIKE $${pIdx})`;
      params.push(`%${search}%`);
      pIdx++;
    }
    if (status && ['active', 'disabled'].includes(status)) {
      where += ` AND u.status = $${pIdx}`;
      params.push(status);
      pIdx++;
    }

    const usersQuery = `
      SELECT u.id, u.name, u.email, u.avatar_url, u.auth_provider, u.status,
             u.last_login, u.last_activity, u.created_at, u.updated_at,
             (SELECT COUNT(*) FROM ai_conversations c WHERE c.user_id = u.id AND c.status = 'active') AS conversation_count,
             (SELECT COUNT(*) FROM ai_messages m WHERE m.user_id = u.id) AS message_count
      FROM public_users u
      ${where}
      ORDER BY u.${sortBy} ${sortDir} NULLS LAST
      LIMIT $${pIdx} OFFSET $${pIdx + 1}
    `;

    const countQuery = `SELECT COUNT(*) as total FROM public_users u ${where}`;

    const [usersResult, countResult] = await Promise.all([
      db.query(usersQuery, [...params, limit, offset]),
      db.query(countQuery, params)
    ]);

    const total = parseInt(countResult.rows[0]?.total || 0, 10);

    const formattedUsers = usersResult.rows.map(u => ({
      ...u,
      conversation_count: parseInt(u.conversation_count, 10) || 0,
      total_conversations: parseInt(u.conversation_count, 10) || 0,
      message_count: parseInt(u.message_count, 10) || 0,
      total_messages: parseInt(u.message_count, 10) || 0
    }));

    const paginationObj = {
      page, limit, total,
      totalPages: Math.ceil(total / limit),
      hasMore: offset + limit < total
    };

    return res.json({
      success: true,
      users: formattedUsers,
      pagination: paginationObj,
      data: {
        users: formattedUsers,
        pagination: paginationObj
      }
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/admin/users/:id - user detail
async function getUser(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isSafeInteger(id) || id < 1) return sendError(res, 400, 'Invalid user ID.');

    const [userResult, loginResult, activityResult, convsResult] = await Promise.all([
      db.query(
        'SELECT id, name, email, avatar_url, auth_provider, status, last_login, last_activity, created_at, updated_at FROM public_users WHERE id = $1',
        [id]
      ),
      db.query(
        'SELECT logged_in_at, auth_method, ip_address FROM user_login_activity WHERE user_id = $1 ORDER BY logged_in_at DESC LIMIT 10',
        [id]
      ),
      db.query(
        'SELECT event_type, metadata, created_at FROM user_activity_log WHERE user_id = $1 ORDER BY created_at DESC LIMIT 20',
        [id]
      ),
      db.query(
        `SELECT c.id, c.title, c.last_message_at, c.created_at,
                (SELECT COUNT(*) FROM ai_messages m WHERE m.conversation_id = c.id) AS message_count
         FROM ai_conversations c
         WHERE c.user_id = $1 AND c.status = 'active'
         ORDER BY c.last_message_at DESC
         LIMIT 10`,
        [id]
      )
    ]);

    if (userResult.rows.length === 0) return sendError(res, 404, 'User not found.');

    const statsResult = await db.query(
      `SELECT
        (SELECT COUNT(*) FROM ai_conversations WHERE user_id = $1 AND status = 'active') AS total_conversations,
        (SELECT COUNT(*) FROM ai_messages WHERE user_id = $1) AS total_messages`,
      [id]
    );

    const user = userResult.rows[0];
    const loginHistory = loginResult.rows;
    const conversations = convsResult.rows.map(c => ({
      ...c,
      message_count: parseInt(c.message_count, 10) || 0
    }));
    const stats = {
      total_conversations: parseInt(statsResult.rows[0]?.total_conversations || 0, 10),
      total_messages: parseInt(statsResult.rows[0]?.total_messages || 0, 10)
    };

    return res.json({
      success: true,
      user,
      login_history: loginHistory,
      activity_log: activityResult.rows,
      conversations,
      stats,
      data: {
        user,
        loginActivity: loginHistory,
        activityLog: activityResult.rows,
        recentConversations: conversations,
        stats
      }
    });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/admin/users/:id/status - enable/disable user
async function updateUserStatus(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isSafeInteger(id) || id < 1) return sendError(res, 400, 'Invalid user ID.');

    const { status } = req.body;
    if (!['active', 'disabled'].includes(status)) {
      return sendError(res, 400, 'Status must be "active" or "disabled".');
    }

    const result = await db.query(
      'UPDATE public_users SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [status, id]
    );
    if (!result.rowCount) return sendError(res, 404, 'User not found.');

    return res.json({
      success: true,
      message: status === 'active' ? 'User account enabled.' : 'User account disabled.',
      user: { id, status }
    });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/admin/users/:id
async function deleteUser(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isSafeInteger(id) || id < 1) return sendError(res, 400, 'Invalid user ID.');

    const result = await db.query('DELETE FROM public_users WHERE id = $1', [id]);
    if (!result.rowCount) return sendError(res, 404, 'User not found.');

    return res.json({ success: true, message: 'User account and all associated data permanently deleted.' });
  } catch (err) {
    next(err);
  }
}

// GET /api/admin/users/stats - dashboard AI/user statistics
async function getUserStats(req, res, next) {
  try {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfWeek = new Date(startOfDay);
    startOfWeek.setDate(startOfDay.getDate() - startOfDay.getDay());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [userStats, aiStats, recentUsers] = await Promise.all([
      db.query(`
        SELECT
          COUNT(*) AS total_users,
          COUNT(CASE WHEN created_at >= $1 THEN 1 END) AS new_today,
          COUNT(CASE WHEN created_at >= $2 THEN 1 END) AS new_this_week,
          COUNT(CASE WHEN created_at >= $3 THEN 1 END) AS new_this_month,
          COUNT(CASE WHEN status = 'active' THEN 1 END) AS active_users,
          COUNT(CASE WHEN last_activity >= $1 THEN 1 END) AS active_today
        FROM public_users
      `, [startOfDay.toISOString(), startOfWeek.toISOString(), startOfMonth.toISOString()]),
      db.query(`
        SELECT
          COUNT(*) AS total_conversations,
          (SELECT COUNT(*) FROM ai_messages) AS total_messages,
          COUNT(CASE WHEN created_at >= $1 THEN 1 END) AS conversations_today,
          (SELECT COUNT(*) FROM ai_messages WHERE created_at >= $1) AS messages_today
        FROM ai_conversations
        WHERE status = 'active'
      `, [startOfDay.toISOString()]),
      db.query(`
        SELECT id, name, email, created_at, status
        FROM public_users
        ORDER BY created_at DESC
        LIMIT 5
      `)
    ]);

    const us = userStats.rows[0] || {};
    const as = aiStats.rows[0] || {};

    const statsObj = {
      total_users: parseInt(us.total_users, 10) || 0,
      new_users_today: parseInt(us.new_today, 10) || 0,
      new_this_week: parseInt(us.new_this_week, 10) || 0,
      new_this_month: parseInt(us.new_this_month, 10) || 0,
      active_users: parseInt(us.active_users, 10) || 0,
      active_today: parseInt(us.active_today, 10) || 0,
      disabled_users: Math.max(0, (parseInt(us.total_users, 10) || 0) - (parseInt(us.active_users, 10) || 0)),
      total_conversations: parseInt(as.total_conversations, 10) || 0,
      total_messages: parseInt(as.total_messages, 10) || 0,
      conversations_today: parseInt(as.conversations_today, 10) || 0,
      messages_today: parseInt(as.messages_today, 10) || 0
    };

    return res.json({
      success: true,
      stats: statsObj,
      data: {
        stats: statsObj,
        users: {
          total: statsObj.total_users,
          newToday: statsObj.new_users_today,
          newThisWeek: statsObj.new_this_week,
          newThisMonth: statsObj.new_this_month,
          activeUsers: statsObj.active_users,
          activeToday: statsObj.active_today
        },
        ai: {
          totalConversations: statsObj.total_conversations,
          totalMessages: statsObj.total_messages,
          conversationsToday: statsObj.conversations_today,
          messagesToday: statsObj.messages_today
        },
        recentUsers: recentUsers.rows
      }
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listUsers,
  getUser,
  updateUserStatus,
  deleteUser,
  getUserStats
};
