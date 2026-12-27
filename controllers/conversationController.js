const db = require('../config/database');
const { logActivity } = require('./userAuthController');

const MAX_HISTORY = 12; // messages to send as context
const TITLE_MAX_CHARS = 60;

function generateTitle(firstUserMessage) {
  // Create a short title from the first user message
  const cleaned = firstUserMessage.trim().replace(/\s+/g, ' ');
  if (cleaned.length <= TITLE_MAX_CHARS) return cleaned;
  // Find a good break point
  const truncated = cleaned.substring(0, TITLE_MAX_CHARS);
  const lastSpace = truncated.lastIndexOf(' ');
  return (lastSpace > 20 ? truncated.substring(0, lastSpace) : truncated) + '...';
}

function sendError(res, status, message) {
  return res.status(status).json({ success: false, message });
}

// GET /api/user/conversations - list conversations with pagination
async function listConversations(req, res, next) {
  try {
    const userId = req.user.id;
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, parseInt(req.query.limit) || 20);
    const offset = (page - 1) * limit;
    const search = typeof req.query.q === 'string' ? req.query.q.trim() : '';

    let query, params;
    if (search) {
      query = `
        SELECT c.id, c.title, c.status, c.is_pinned, c.last_message_at, c.created_at, c.updated_at,
               (SELECT content FROM ai_messages WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1) AS last_message_preview,
               (SELECT COUNT(*) FROM ai_messages WHERE conversation_id = c.id) AS message_count
        FROM ai_conversations c
        WHERE c.user_id = $1 AND c.status = 'active'
          AND (c.title ILIKE $2 OR EXISTS (
            SELECT 1 FROM ai_messages m WHERE m.conversation_id = c.id AND m.content ILIKE $2
          ))
        ORDER BY c.is_pinned DESC, c.last_message_at DESC
        LIMIT $3 OFFSET $4
      `;
      params = [userId, `%${search}%`, limit, offset];
    } else {
      query = `
        SELECT c.id, c.title, c.status, c.is_pinned, c.last_message_at, c.created_at, c.updated_at,
               (SELECT content FROM ai_messages WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1) AS last_message_preview,
               (SELECT COUNT(*) FROM ai_messages WHERE conversation_id = c.id) AS message_count
        FROM ai_conversations c
        WHERE c.user_id = $1 AND c.status = 'active'
        ORDER BY c.is_pinned DESC, c.last_message_at DESC
        LIMIT $2 OFFSET $3
      `;
      params = [userId, limit, offset];
    }

    const result = await db.query(query, params);

    const countQuery = search
      ? `SELECT COUNT(*) as total FROM ai_conversations c WHERE c.user_id = $1 AND c.status = 'active' AND (c.title ILIKE $2 OR EXISTS (SELECT 1 FROM ai_messages m WHERE m.conversation_id = c.id AND m.content ILIKE $2))`
      : `SELECT COUNT(*) as total FROM ai_conversations WHERE user_id = $1 AND status = 'active'`;
    const countParams = search ? [userId, `%${search}%`] : [userId];
    const countResult = await db.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0]?.total || 0, 10);

    const formattedConversations = result.rows.map(c => ({
      ...c,
      message_count: parseInt(c.message_count, 10),
      last_message_preview: c.last_message_preview
        ? c.last_message_preview.substring(0, 120)
        : null
    }));

    return res.json({
      success: true,
      conversations: formattedConversations,
      data: {
        conversations: formattedConversations,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
          hasMore: offset + limit < total
        }
      }
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/user/conversations - create new conversation
async function createConversation(req, res, next) {
  try {
    const userId = req.user.id;
    const title = (req.body?.title && typeof req.body.title === 'string' && req.body.title.trim())
      ? req.body.title.trim().substring(0, 100)
      : 'New Chat';

    const result = await db.query(
      `INSERT INTO ai_conversations (user_id, title, last_message_at)
       VALUES ($1, $2, CURRENT_TIMESTAMP)
       RETURNING id, title, status, last_message_at, created_at`,
      [userId, title]
    );

    const conversation = result.rows[0] || { id: result.lastInsertRowid, title, status: 'active' };

    await logActivity(userId, 'conversation_created', { conversationId: conversation.id });

    return res.status(201).json({
      success: true,
      conversation,
      data: conversation
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/user/conversations/:id - get conversation with messages
async function getConversation(req, res, next) {
  try {
    const userId = req.user.id;
    const convId = parseInt(req.params.id, 10);
    if (!Number.isSafeInteger(convId) || convId < 1) return sendError(res, 400, 'Invalid conversation ID.');

    const convResult = await db.query(
      'SELECT id, title, status, last_message_at, created_at, updated_at FROM ai_conversations WHERE id = $1 AND user_id = $2',
      [convId, userId]
    );
    if (convResult.rows.length === 0) {
      return sendError(res, 404, 'Conversation not found or access denied.');
    }

    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, parseInt(req.query.limit) || 50);
    const offset = (page - 1) * limit;

    const msgResult = await db.query(
      `SELECT id, role, content, model, created_at
       FROM ai_messages
       WHERE conversation_id = $1
       ORDER BY created_at ASC, id ASC
       LIMIT $2 OFFSET $3`,
      [convId, limit, offset]
    );

    const totalResult = await db.query(
      'SELECT COUNT(*) as total FROM ai_messages WHERE conversation_id = $1',
      [convId]
    );
    const total = parseInt(totalResult.rows[0]?.total || 0, 10);

    return res.json({
      success: true,
      conversation: convResult.rows[0],
      messages: msgResult.rows,
      data: {
        conversation: convResult.rows[0],
        messages: msgResult.rows,
        pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
      }
    });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/user/conversations/:id - rename conversation
async function updateConversation(req, res, next) {
  try {
    const userId = req.user.id;
    const convId = parseInt(req.params.id, 10);
    if (!Number.isSafeInteger(convId) || convId < 1) return sendError(res, 400, 'Invalid conversation ID.');

    if (typeof req.body?.is_pinned === 'boolean' && req.body?.title === undefined) {
      const pinned = await db.query(
        'UPDATE ai_conversations SET is_pinned = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 AND user_id = $3',
        [req.body.is_pinned, convId, userId]
      );
      if (!pinned.rowCount) return sendError(res, 404, 'Conversation not found.');
      return res.json({
        success: true,
        message: req.body.is_pinned ? 'Conversation pinned.' : 'Conversation unpinned.',
        conversation: { id: convId, is_pinned: req.body.is_pinned }
      });
    }

    const { title } = req.body || {};
    if (!title || typeof title !== 'string' || title.trim().length < 1) {
      return sendError(res, 400, 'Title is required.');
    }
    const cleanTitle = title.trim().substring(0, 255);

    const result = await db.query(
      'UPDATE ai_conversations SET title = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 AND user_id = $3',
      [cleanTitle, convId, userId]
    );
    if (!result.rowCount) return sendError(res, 404, 'Conversation not found.');

    const updated = { id: convId, title: cleanTitle };
    return res.json({
      success: true,
      message: 'Conversation renamed.',
      conversation: updated,
      data: updated
    });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/user/conversations/:id
async function deleteConversation(req, res, next) {
  try {
    const userId = req.user.id;
    const convId = parseInt(req.params.id, 10);
    if (!Number.isSafeInteger(convId) || convId < 1) return sendError(res, 400, 'Invalid conversation ID.');

    // Soft delete
    const result = await db.query(
      `UPDATE ai_conversations SET status = 'deleted', updated_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND user_id = $2`,
      [convId, userId]
    );
    if (!result.rowCount) return sendError(res, 404, 'Conversation not found.');

    await logActivity(userId, 'conversation_deleted', { conversationId: convId });

    return res.json({ success: true, message: 'Conversation deleted.' });
  } catch (err) {
    next(err);
  }
}

// POST /api/user/conversations/:id/messages - send a message and get AI reply
async function sendMessage(req, res, next) {
  try {
    const userId = req.user.id;
    const convId = parseInt(req.params.id, 10);
    if (!Number.isSafeInteger(convId) || convId < 1) return sendError(res, 400, 'Invalid conversation ID.');

    const question = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (!question || question.length > 4000) {
      return sendError(res, 400, 'Message must be between 1 and 4,000 characters.');
    }

    // Verify ownership
    const convResult = await db.query(
      'SELECT id, title FROM ai_conversations WHERE id = $1 AND user_id = $2 AND status = $3',
      [convId, userId, 'active']
    );
    if (convResult.rows.length === 0) {
      return sendError(res, 404, 'Conversation not found or access denied.');
    }

    const conversation = convResult.rows[0];

    // Save user message
    const userMsgResult = await db.query(
      'INSERT INTO ai_messages (conversation_id, user_id, role, content) VALUES ($1, $2, $3, $4) RETURNING id, created_at',
      [convId, userId, 'user', question]
    );
    const userMsg = userMsgResult.rows[0] || { id: userMsgResult.lastInsertRowid };

    // Get conversation history for context
    const historyResult = await db.query(
      `SELECT role, content FROM ai_messages
       WHERE conversation_id = $1
       ORDER BY created_at ASC, id ASC`,
      [convId]
    );

    // Build history excluding the just-inserted user message
    const allMessages = historyResult.rows;
    const historyForAI = allMessages
      .slice(0, -1) // exclude latest (the one we just inserted)
      .slice(-MAX_HISTORY)
      .filter(m => ['user', 'assistant'].includes(m.role));

    // Call AI
    const aiController = require('./aiAssistantController');
    let answer = '';
    let model = 'openai/gpt-4.1-mini';
    let sources = [];

    try {
      const result = await aiController.generateAnswerForChat({
        question,
        history: historyForAI,
        language: req.body?.language,
        mode: req.body?.mode,
        userId,
        documentId: req.body?.documentId,
        imageId: req.body?.imageId,
        webSearchEnabled: req.body?.web_search_enabled
      });
      answer = result.answer;
      model = result.model || model;
      sources = result.sources || [];
    } catch (aiErr) {
      console.error('Conversation AI generation error:', aiErr?.message || aiErr);
      // If AI fails, still save error placeholder and return useful error
      await db.query(
        'UPDATE ai_conversations SET last_message_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = $1',
        [convId]
      );
      const errorMsg = aiErr?.message && !aiErr.message.includes('HTTP')
        ? `The AI assistant encountered an issue: ${aiErr.message}`
        : 'The AI assistant could not generate a response. Please try again.';
      return sendError(res, 502, errorMsg);
    }

    // Save AI response
    const aiMsgResult = await db.query(
      'INSERT INTO ai_messages (conversation_id, user_id, role, content, model) VALUES ($1, $2, $3, $4, $5) RETURNING id, created_at',
      [convId, userId, 'assistant', answer, model]
    );
    const aiMsg = aiMsgResult.rows[0] || { id: aiMsgResult.lastInsertRowid };

    // Auto-generate title on first message pair
    let updatedTitle = conversation.title;
    if (conversation.title === 'New Chat') {
      updatedTitle = generateTitle(question);
      await db.query(
        'UPDATE ai_conversations SET title = $1, last_message_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
        [updatedTitle, convId]
      );
    } else {
      await db.query(
        'UPDATE ai_conversations SET last_message_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = $1',
        [convId]
      );
    }

    // Update user's last_activity
    await db.query('UPDATE public_users SET last_activity = CURRENT_TIMESTAMP WHERE id = $1', [userId]);

    return res.json({
      success: true,
      data: {
        userMessage: {
          id: userMsg.id,
          role: 'user',
          content: question,
          created_at: userMsg.created_at
        },
        aiMessage: {
          id: aiMsg.id,
          role: 'assistant',
          content: answer,
          model,
          created_at: aiMsg.created_at,
          sources
        },
        conversation: {
          id: convId,
          title: updatedTitle
        }
      }
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/user/conversations/:id/messages/stream  - SSE streaming AI reply
async function streamMessage(req, res, next) {
  try {
    const userId = req.user.id;
    const convId = parseInt(req.params.id, 10);
    if (!Number.isSafeInteger(convId) || convId < 1) {
      return res.status(400).json({ success: false, message: 'Invalid conversation ID.' });
    }

    const question = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (!question || question.length > 4000) {
      return res.status(400).json({ success: false, message: 'Message must be between 1 and 4,000 characters.' });
    }

    // Verify ownership
    const convResult = await db.query(
      'SELECT id, title FROM ai_conversations WHERE id = $1 AND user_id = $2 AND status = $3',
      [convId, userId, 'active']
    );
    if (convResult.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Conversation not found or access denied.' });
    }
    const conversation = convResult.rows[0];

    const aiController = require('./aiAssistantController');
    if (!aiController.hasProviderKey()) {
      return sendError(res, 503, 'The AI service is not configured. Please contact the site administrator.');
    }

    // Save user message first
    const userMsgResult = await db.query(
      'INSERT INTO ai_messages (conversation_id, user_id, role, content) VALUES ($1, $2, $3, $4) RETURNING id, created_at',
      [convId, userId, 'user', question]
    );
    const userMsg = userMsgResult.rows[0] || { id: userMsgResult.lastInsertRowid };

    // Get conversation history for context
    const historyResult = await db.query(
      `SELECT role, content FROM ai_messages WHERE conversation_id = $1 ORDER BY created_at ASC, id ASC`,
      [convId]
    );
    const historyForAI = historyResult.rows
      .slice(0, -1)  // exclude just-inserted user message
      .slice(-MAX_HISTORY)
      .filter(m => ['user', 'assistant'].includes(m.role));

    // Set up SSE headers immediately — client starts receiving within milliseconds
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    let answer = '';
    let model = 'openai/gpt-4.1-mini';
    let sources = [];

    // Helper to send SSE events
    const sendEvent = (event, data) => {
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    try {
      const result = await aiController.streamAnswerForChat({
        question,
        history: historyForAI,
        language: req.body?.language,
        mode: req.body?.mode,
        userId,
        documentId: req.body?.documentId,
        imageId: req.body?.imageId,
        webSearchEnabled: req.body?.web_search_enabled,
        onChunk: (delta) => {
          sendEvent('chunk', { delta });
        }
      });
      answer = result.answer;
      model = result.model || model;
      sources = result.sources || [];
    } catch (aiErr) {
      console.error('Streaming AI error:', aiErr?.message || aiErr);
      sendEvent('error', { message: 'The assistant could not generate a response right now. Please try again shortly.' });
      res.end();
      return;
    }

    // Save AI response to DB
    const aiMsgResult = await db.query(
      'INSERT INTO ai_messages (conversation_id, user_id, role, content, model) VALUES ($1, $2, $3, $4, $5) RETURNING id, created_at',
      [convId, userId, 'assistant', answer, model]
    );
    const aiMsg = aiMsgResult.rows[0] || { id: aiMsgResult.lastInsertRowid };

    // Auto-generate title on first message pair
    let updatedTitle = conversation.title;
    if (conversation.title === 'New Chat') {
      updatedTitle = generateTitle(question);
      await db.query(
        'UPDATE ai_conversations SET title = $1, last_message_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
        [updatedTitle, convId]
      );
    } else {
      await db.query(
        'UPDATE ai_conversations SET last_message_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = $1',
        [convId]
      );
    }

    // Update user last_activity
    await db.query('UPDATE public_users SET last_activity = CURRENT_TIMESTAMP WHERE id = $1', [userId]);

    // Send final done event with metadata
    sendEvent('done', {
      userMessage: { id: userMsg.id, role: 'user', content: question, created_at: userMsg.created_at },
      aiMessage: { id: aiMsg.id, role: 'assistant', content: answer, model, created_at: aiMsg.created_at },
      sources,
      conversation: { id: convId, title: updatedTitle }
    });

    res.end();
  } catch (err) {
    if (!res.headersSent) {
      next(err);
    } else {
      console.error('Stream error after headers sent:', err.message);
      res.end();
    }
  }
}

module.exports = {
  listConversations,
  createConversation,
  getConversation,
  updateConversation,
  deleteConversation,
  sendMessage,
  streamMessage
};
