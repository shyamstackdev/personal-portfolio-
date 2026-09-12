const { app } = require('../server');
const db = require('../config/database');

let initialization;

async function initialize() {
  if (!initialization) {
    initialization = (async () => {
      const dbType = await db.initializeDatabase();
      console.log(`Database initialized using engine: [${dbType.toUpperCase()}]`);

      const userCheck = await db.query('SELECT COUNT(*) as count FROM users');
      if (parseInt(userCheck.rows[0].count, 10) === 0) {
        const seedDatabase = require('../database/seed');
        await seedDatabase();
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
