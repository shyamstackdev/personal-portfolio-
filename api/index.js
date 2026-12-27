const { app } = require('../server');
const db = require('../config/database');
const ensureFeaturedProjectCaseStudies = require('../database/projectCaseStudies');
const ensureAiSchema = require('../database/aiSchema');
const ensureChatSchema = require('../database/chatSchema');
const ensureLegalSchema = require('../database/legalSchema');
const ensureHomepageStatisticsMigration = require('../database/cmsMigrations');
const ensureBlogPinningMigration = require('../database/blogMigrations');
const { ensurePageIntroductions } = require('../database/pageIntroductions');

let initialization;

async function initialize() {
  if (!initialization) {
    initialization = (async () => {
      const dbType = await db.initializeDatabase();
      console.log(`Database initialized using engine: [${dbType.toUpperCase()}]`);
      await ensureAiSchema();
      await ensureChatSchema();
      await ensureLegalSchema();
      await ensureFeaturedProjectCaseStudies();
      await ensureHomepageStatisticsMigration();
      await ensureBlogPinningMigration();
      await ensurePageIntroductions();
      const userCheck = await db.query('SELECT COUNT(*) as count FROM users');
      if (parseInt(userCheck.rows[0].count, 10) === 0) {
        if (process.env.VERCEL) {
          console.warn('No production admin found; automatic demo seeding skipped.');
        } else {
          const seedDatabase = require('../database/seed');
          await seedDatabase();
        }
      }
    })();
  }

  return initialization;
}

module.exports = async function handler(req, res) {
  try {
    await initialize();
    return app(req, res);
  } catch (error) {
    console.error('Failed to initialize application:', error);
    return res.status(500).json({ error: 'Application initialization failed' });
  }
};
