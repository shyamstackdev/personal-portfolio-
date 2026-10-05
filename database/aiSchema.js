const db = require('../config/database');

function splitSeedContent(content, maxLength = 1200) {
  const paragraphs = content.split(/\n+/).map(paragraph => paragraph.trim()).filter(Boolean);
  const chunks = [];
  let current = '';
  for (const paragraph of paragraphs) {
    let remainder = paragraph;
    while (remainder.length > maxLength) {
      const boundary = remainder.lastIndexOf(' ', maxLength);
      const splitAt = boundary > maxLength * 0.55 ? boundary : maxLength;
      if (current) chunks.push(current);
      chunks.push(remainder.slice(0, splitAt).trim());
      current = '';
      remainder = remainder.slice(splitAt).trim();
    }
    if (!remainder) continue;
    if (current && current.length + remainder.length + 1 > maxLength) {
      chunks.push(current);
      current = remainder;
    } else {
      current = current ? `${current}\n${remainder}` : remainder;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

async function ensureAiSchema() {
  const idType = db.getDbType() === 'sqlite'
    ? 'INTEGER PRIMARY KEY AUTOINCREMENT'
    : 'SERIAL PRIMARY KEY';

  await db.query(`
    CREATE TABLE IF NOT EXISTS ai_knowledge_documents (
      id ${idType},
      title VARCHAR(255) NOT NULL,
      category VARCHAR(100) NOT NULL DEFAULT 'general',
      source_type VARCHAR(20) NOT NULL DEFAULT 'custom',
      source_url TEXT NOT NULL DEFAULT '',
      content TEXT NOT NULL,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await db.query(`
    CREATE TABLE IF NOT EXISTS ai_knowledge_chunks (
      id ${idType},
      document_id INTEGER NOT NULL REFERENCES ai_knowledge_documents(id) ON DELETE CASCADE,
      chunk_index INTEGER NOT NULL,
      content TEXT NOT NULL,
      embedding TEXT NOT NULL DEFAULT '[]',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE (document_id, chunk_index)
    )
  `);
  await db.query(`
    CREATE TABLE IF NOT EXISTS ai_instructions (
      id ${idType},
      title VARCHAR(255) NOT NULL,
      topic VARCHAR(100) NOT NULL DEFAULT 'all',
      condition_text TEXT NOT NULL DEFAULT '',
      instruction TEXT NOT NULL,
      priority INTEGER NOT NULL DEFAULT 100,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await db.query(`
    CREATE TABLE IF NOT EXISTS ai_instruction_versions (
      id ${idType},
      instruction_id INTEGER NOT NULL,
      title VARCHAR(255) NOT NULL,
      topic VARCHAR(100) NOT NULL,
      condition_text TEXT NOT NULL,
      instruction TEXT NOT NULL,
      priority INTEGER NOT NULL,
      is_active BOOLEAN NOT NULL,
      changed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      changed_by VARCHAR(255) NOT NULL DEFAULT 'admin'
    )
  `);
  await db.query(`
    CREATE TABLE IF NOT EXISTS ai_configuration (
      id INTEGER PRIMARY KEY,
      model VARCHAR(100) NOT NULL DEFAULT 'openai/gpt-4.1-mini',
      web_search_enabled BOOLEAN NOT NULL DEFAULT TRUE,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await db.query(`
    CREATE TABLE IF NOT EXISTS ai_schema_migrations (
      name VARCHAR(150) PRIMARY KEY,
      applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await db.query(
    `INSERT INTO ai_configuration (id, model, web_search_enabled)
     VALUES (1, 'openai/gpt-4.1-mini', TRUE)
     ON CONFLICT (id) DO NOTHING`
  );
  await db.query(
    `UPDATE ai_configuration SET model = 'openai/gpt-4.1-mini'
     WHERE id = 1 AND model = 'gpt-4.1-mini'`
  );
  const seedMigration = 'portfolio-ai-knowledge-v2';
  const claim = await db.query(
    `INSERT INTO ai_schema_migrations (name) VALUES ($1)
     ON CONFLICT (name) DO NOTHING RETURNING name`,
    [seedMigration]
  );
  if (claim.rows.length) {
    const documents = require('./aiKnowledgeSeed');
    const titleParameters = documents.map((_, index) => `$${index + 1}`).join(', ');
    try {
      await db.query(
        `DELETE FROM ai_knowledge_documents
         WHERE source_type = 'portfolio' AND title IN (${titleParameters})
           AND id NOT IN (
             SELECT MIN(id) FROM ai_knowledge_documents
             WHERE source_type = 'portfolio' AND title IN (${titleParameters})
             GROUP BY title
           )`,
        documents.map(document => document.title)
      );
      for (const document of documents) {
        const existing = await db.query(
          `SELECT id FROM ai_knowledge_documents
           WHERE title = $1 AND category = $2 AND source_type = 'portfolio'
           ORDER BY id ASC LIMIT 1`,
          [document.title, document.category]
        );
        if (existing.rows.length) continue;
        const created = await db.query(
          `INSERT INTO ai_knowledge_documents (title, category, source_type, source_url, content, is_active)
           VALUES ($1, $2, 'portfolio', '', $3, TRUE) RETURNING id`,
          [document.title, document.category, document.content]
        );
        const documentId = created.rows[0]?.id || created.lastInsertRowid;
        const chunks = splitSeedContent(document.content);
        for (let index = 0; index < chunks.length; index += 1) {
          await db.query(
            `INSERT INTO ai_knowledge_chunks (document_id, chunk_index, content, embedding)
             VALUES ($1, $2, $3, '[]')`,
            [documentId, index, chunks[index]]
          );
        }
      }
    } catch (error) {
      await db.query('DELETE FROM ai_schema_migrations WHERE name = $1', [seedMigration]);
      throw error;
    }
  }
  await db.query('CREATE INDEX IF NOT EXISTS idx_ai_knowledge_active ON ai_knowledge_documents(is_active, source_type)');
  await db.query('CREATE INDEX IF NOT EXISTS idx_ai_chunks_document ON ai_knowledge_chunks(document_id, chunk_index)');
  await db.query('CREATE INDEX IF NOT EXISTS idx_ai_instructions_active ON ai_instructions(is_active, priority)');
  await db.query('CREATE INDEX IF NOT EXISTS idx_ai_instruction_versions_id ON ai_instruction_versions(instruction_id, changed_at)');
}

module.exports = ensureAiSchema;
