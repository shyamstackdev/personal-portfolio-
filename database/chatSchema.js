const db = require('../config/database');

async function ensureChatSchema() {
  const dbType = db.getDbType();
  const isPostgres = dbType === 'postgres';

  // 1. Public Users table (separate from admin users)
  if (isPostgres) {
    await db.query(`
      CREATE TABLE IF NOT EXISTS public_users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(255) NOT NULL UNIQUE,
        password_hash VARCHAR(255),
        avatar_url VARCHAR(500),
        auth_provider VARCHAR(50) NOT NULL DEFAULT 'email',
        status VARCHAR(20) NOT NULL DEFAULT 'active',
        last_login TIMESTAMP WITH TIME ZONE,
        last_activity TIMESTAMP WITH TIME ZONE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS user_login_activity (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES public_users(id) ON DELETE CASCADE,
        logged_in_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        auth_method VARCHAR(50) NOT NULL DEFAULT 'email',
        ip_address VARCHAR(50),
        user_agent TEXT
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS user_activity_log (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES public_users(id) ON DELETE CASCADE,
        event_type VARCHAR(80) NOT NULL,
        metadata TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS ai_conversations (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES public_users(id) ON DELETE CASCADE,
        title VARCHAR(255) NOT NULL DEFAULT 'New Chat',
        status VARCHAR(20) NOT NULL DEFAULT 'active',
        is_pinned BOOLEAN NOT NULL DEFAULT FALSE,
        last_message_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS ai_messages (
        id SERIAL PRIMARY KEY,
        conversation_id INTEGER NOT NULL REFERENCES ai_conversations(id) ON DELETE CASCADE,
        user_id INTEGER NOT NULL REFERENCES public_users(id) ON DELETE CASCADE,
        role VARCHAR(20) NOT NULL,
        content TEXT NOT NULL,
        model VARCHAR(100),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Indexes
    await db.query('CREATE INDEX IF NOT EXISTS idx_public_users_email ON public_users(email)');
    await db.query('CREATE INDEX IF NOT EXISTS idx_public_users_status ON public_users(status)');
    await db.query('CREATE INDEX IF NOT EXISTS idx_public_users_created ON public_users(created_at)');
    await db.query('CREATE INDEX IF NOT EXISTS idx_user_login_user ON user_login_activity(user_id, logged_in_at)');
    await db.query('CREATE INDEX IF NOT EXISTS idx_user_activity_user ON user_activity_log(user_id, created_at)');
    await db.query('CREATE INDEX IF NOT EXISTS idx_conversations_user ON ai_conversations(user_id, last_message_at)');
    await db.query('CREATE INDEX IF NOT EXISTS idx_messages_conversation ON ai_messages(conversation_id, created_at)');
    await db.query('CREATE INDEX IF NOT EXISTS idx_messages_user ON ai_messages(user_id)');

  } else {
    // SQLite fallback
    await db.query(`
      CREATE TABLE IF NOT EXISTS public_users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT,
        avatar_url TEXT,
        auth_provider TEXT NOT NULL DEFAULT 'email',
        status TEXT NOT NULL DEFAULT 'active',
        last_login DATETIME,
        last_activity DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS user_login_activity (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        logged_in_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        auth_method TEXT NOT NULL DEFAULT 'email',
        ip_address TEXT,
        user_agent TEXT
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS user_activity_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        event_type TEXT NOT NULL,
        metadata TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS ai_conversations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        title TEXT NOT NULL DEFAULT 'New Chat',
        status TEXT NOT NULL DEFAULT 'active',
        is_pinned INTEGER NOT NULL DEFAULT 0,
        last_message_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS ai_messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        conversation_id INTEGER NOT NULL,
        user_id INTEGER NOT NULL,
        role TEXT NOT NULL,
        content TEXT NOT NULL,
        model TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await db.query('CREATE INDEX IF NOT EXISTS idx_public_users_email ON public_users(email)');
    await db.query('CREATE INDEX IF NOT EXISTS idx_conversations_user ON ai_conversations(user_id, last_message_at)');
    await db.query('CREATE INDEX IF NOT EXISTS idx_messages_conversation ON ai_messages(conversation_id, created_at)');
  }

  if (isPostgres) {
    await db.query('ALTER TABLE ai_conversations ADD COLUMN IF NOT EXISTS is_pinned BOOLEAN NOT NULL DEFAULT FALSE');
    await db.query('ALTER TABLE uploaded_assets ADD COLUMN IF NOT EXISTS user_id INTEGER REFERENCES public_users(id) ON DELETE CASCADE');
  } else {
    const conversationColumns = await db.query("SELECT name FROM pragma_table_info('ai_conversations')");
    if (!conversationColumns.rows.some(column => column.name === 'is_pinned')) {
      await db.query('ALTER TABLE ai_conversations ADD COLUMN is_pinned INTEGER NOT NULL DEFAULT 0');
    }
    const assetColumns = await db.query("SELECT name FROM pragma_table_info('uploaded_assets')");
    if (!assetColumns.rows.some(column => column.name === 'user_id')) {
      await db.query('ALTER TABLE uploaded_assets ADD COLUMN user_id INTEGER REFERENCES public_users(id) ON DELETE CASCADE');
    }
  }

  await db.query(`
    CREATE TABLE IF NOT EXISTS ai_user_preferences (
      user_id INTEGER PRIMARY KEY REFERENCES public_users(id) ON DELETE CASCADE,
      response_language VARCHAR(8) NOT NULL DEFAULT 'auto',
      assistant_mode VARCHAR(20) NOT NULL DEFAULT 'portfolio',
      web_search_enabled BOOLEAN NOT NULL DEFAULT TRUE,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await db.query(`
    CREATE TABLE IF NOT EXISTS ai_user_documents (
      id ${isPostgres ? 'SERIAL PRIMARY KEY' : 'INTEGER PRIMARY KEY AUTOINCREMENT'},
      user_id INTEGER NOT NULL REFERENCES public_users(id) ON DELETE CASCADE,
      title VARCHAR(255) NOT NULL,
      file_name VARCHAR(255) NOT NULL,
      content TEXT NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await db.query('CREATE INDEX IF NOT EXISTS idx_ai_user_documents_owner ON ai_user_documents(user_id, created_at)');
  await db.query('CREATE INDEX IF NOT EXISTS idx_conversations_pinned ON ai_conversations(user_id, is_pinned, last_message_at)');

  console.log('✅ Chat schema verified.');
}

module.exports = ensureChatSchema;
