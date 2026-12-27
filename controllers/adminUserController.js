const db = require('../config/database');
const { strToU8, zipSync } = require('fflate');

const USER_SORT_COLUMNS = ['created_at', 'last_login', 'last_activity', 'name', 'email'];

function getUserListFilters(query) {
  const search = typeof query.q === 'string' ? query.q.trim() : '';
  const status = ['active', 'disabled'].includes(query.status) ? query.status : '';
  const sortBy = USER_SORT_COLUMNS.includes(query.sort) ? query.sort : 'created_at';
  const sortDir = query.dir === 'asc' ? 'ASC' : 'DESC';
  const whereParts = [];
  const params = [];

  if (search) {
    params.push(`%${search}%`);
    const nameSearchParam = params.length;
    params.push(`%${search}%`);
    whereParts.push(`(u.name ILIKE $${nameSearchParam} OR u.email ILIKE $${params.length})`);
  }
  if (status) {
    params.push(status);
    whereParts.push(`u.status = $${params.length}`);
  }

  return {
    where: whereParts.length ? `WHERE ${whereParts.join(' AND ')}` : '',
    params,
    sortBy,
    sortDir
  };
}

function sendError(res, status, message) {
  return res.status(status).json({ success: false, message });
}

// GET /api/admin/users - list all public users with stats
async function listUsers(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, parseInt(req.query.limit) || 20);
    const offset = (page - 1) * limit;
    const { where, params, sortBy, sortDir } = getUserListFilters(req.query);
    const limitParam = params.length + 1;

    const usersQuery = `
      SELECT u.id, u.name, u.email, u.avatar_url, u.auth_provider, u.status,
             u.last_login, u.last_activity, u.created_at, u.updated_at,
             (SELECT COUNT(*) FROM ai_conversations c WHERE c.user_id = u.id AND c.status = 'active') AS conversation_count,
             (SELECT COUNT(*) FROM ai_messages m WHERE m.user_id = u.id) AS message_count
      FROM public_users u
      ${where}
      ORDER BY u.${sortBy} ${sortDir} NULLS LAST
      LIMIT $${limitParam} OFFSET $${limitParam + 1}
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

// GET /api/admin/users/export - export filtered users without authentication data
async function exportUsers(req, res, next) {
  try {
    const format = typeof req.query.format === 'string' ? req.query.format.toLowerCase() : '';
    if (!['csv', 'xlsx'].includes(format)) {
      return sendError(res, 400, 'Choose csv or xlsx export format.');
    }

    const { where, params, sortBy, sortDir } = getUserListFilters(req.query);
    const result = await db.query(
      `SELECT u.name, u.email, u.created_at, u.status, u.last_activity,
              (SELECT COUNT(*) FROM ai_messages m WHERE m.user_id = u.id) AS ai_message_count
       FROM public_users u
       ${where}
       ORDER BY u.${sortBy} ${sortDir} NULLS LAST`,
      params
    );
    const records = result.rows.map(user => ({
      name: user.name || '',
      email: user.email || '',
      registered_at: user.created_at || '',
      status: user.status || '',
      last_activity: user.last_activity || '',
      ai_message_count: Number(user.ai_message_count) || 0
    }));

    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (format === 'csv') {
      const headers = ['Name', 'Email', 'Registration Date', 'Account Status', 'Last Activity', 'AI Message Count'];
      const csvCell = value => {
        let text = String(value ?? '');
        if (/^[\s]*[=+\-@]/.test(text)) text = `'${text}`;
        return `"${text.replace(/"/g, '""')}"`;
      };
      const lines = [
        headers.map(csvCell).join(','),
        ...records.map(user => [
          user.name, user.email, user.registered_at, user.status, user.last_activity, user.ai_message_count
        ].map(csvCell).join(','))
      ];
      res.type('text/csv; charset=utf-8')
        .setHeader('Content-Disposition', 'attachment; filename="users.csv"')
        .send(`\uFEFF${lines.join('\r\n')}`);
      return;
    }

    const columns = [
      ['Name', 'name'],
      ['Email', 'email'],
      ['Registration Date', 'registered_at'],
      ['Account Status', 'status'],
      ['Last Activity', 'last_activity'],
      ['AI Message Count', 'ai_message_count']
    ];
    const escapeXml = value => String(value ?? '')
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
    const columnName = number => {
      let value = number;
      let name = '';
      while (value > 0) {
        const remainder = (value - 1) % 26;
        name = String.fromCharCode(65 + remainder) + name;
        value = Math.floor((value - 1) / 26);
      }
      return name;
    };
    const xmlCell = (reference, value, numeric = false) => numeric
      ? `<c r="${reference}"><v>${Number(value) || 0}</v></c>`
      : `<c r="${reference}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(value)}</t></is></c>`;
    const rows = [
      columns.map(([header]) => header),
      ...records.map(user => columns.map(([, key]) => user[key]))
    ];
    const sheetRows = rows.map((row, rowIndex) => {
      const rowNumber = rowIndex + 1;
      const cells = row.map((value, columnIndex) =>
        xmlCell(`${columnName(columnIndex + 1)}${rowNumber}`, value, rowIndex > 0 && columnIndex === 5)
      ).join('');
      return `<row r="${rowNumber}">${cells}</row>`;
    }).join('');
    const sheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
      <worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
        <dimension ref="A1:F${rows.length}"/>
        <sheetViews><sheetView workbookViewId="0"/></sheetViews>
        <sheetFormatPr defaultRowHeight="15"/>
        <sheetData>${sheetRows}</sheetData>
      </worksheet>`;
    const files = {
      '[Content_Types].xml': strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'),
      '_rels/.rels': strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'),
      'xl/workbook.xml': strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Users" sheetId="1" r:id="rId1"/></sheets></workbook>'),
      'xl/_rels/workbook.xml.rels': strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>'),
      'xl/worksheets/sheet1.xml': strToU8(sheetXml)
    };
    const buffer = zipSync(files);
    res.type('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
      .setHeader('Content-Disposition', 'attachment; filename="users.xlsx"')
      .send(Buffer.from(buffer));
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
  exportUsers,
  getUser,
  updateUserStatus,
  deleteUser,
  getUserStats
};
