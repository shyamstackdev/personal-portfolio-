const db = require('../config/database');

const featuredProjects = [
  {
    key: 'recipe mix',
    title: 'Recipe Mix — Recipe Discovery App',
    description: 'A Flutter recipe-discovery app for finding meals by cuisine, meal type, difficulty, and cooking time, with Nepali and Himalayan dishes, personalized suggestions, Surprise Me, recently viewed recipes, and an AI Food Coach for ingredient-based inspiration.',
    problem: 'Choosing what to cook can become a search problem: people need recipes that fit a cuisine, meal type, skill level, time available, or ingredients already on hand. Nepali and Himalayan dishes also need a clear place in the discovery experience.',
    solution: 'Designed a mobile recipe-discovery experience with search and filters for cuisine, meal type, difficulty, and cooking time. Added Nepali and Himalayan collections, personalized suggestions, Surprise Me, recently viewed recipes, and an AI Food Coach for ingredient-based meal inspiration.',
    impact: 'Gives home cooks several practical paths from intent to a recipe: narrow results with filters, explore regional dishes, revisit something they viewed, get a surprise suggestion, or find inspiration from ingredients they already have.',
    architecture: 'Built with Flutter and Dart, with Node.js, Firebase, and MySQL in the documented project stack. The product experience is organized around discovery, filtering, recommendations, viewing history, and ingredient-led coaching.',
    techStack: ['Dart', 'Flutter', 'Node.js', 'Firebase', 'MySQL']
  },
  {
    key: 'growlly',
    title: 'Growlly — Goals & Personal Growth',
    description: 'A productivity and personal-growth application that helps people turn intentions into action through goals, milestones, routines, consistency, and progress tracking.',
    problem: 'Personal goals can remain good intentions when they are difficult to break into manageable steps, turn into repeatable routines, and review consistently over time.',
    solution: 'Centered the product on goal setting, milestones, routines, consistency, and progress so users can connect what they want to achieve with the actions and checkpoints that move them forward.',
    impact: 'Creates a structured path from intention to action: goals establish direction, milestones make progress visible, routines support consistency, and progress reviews help users reflect on how they are doing.',
    architecture: 'Organized the experience as a progress loop: goal setting establishes direction, milestones break goals into checkpoints, routines support consistency, and progress reviews help users reflect on how they are doing.',
    techStack: []
  },
  {
    key: 'fitsathi',
    title: 'FitSathi — Gym Membership & Fitness App',
    description: 'A fitness membership app for managing gym profiles, goals, plans, trials, subscriptions, QR-code payments, receipts, and member connections.',
    problem: 'Joining and staying active at a gym can involve disconnected steps for setting goals, comparing memberships, starting a trial, renewing or upgrading a plan, and keeping payment records.',
    solution: 'Designed a member journey covering authentication, profile management, fitness goals, membership selection, trials, subscription renewals and upgrades, QR-code payments, and digital receipts. Added community features for members to follow, connect, and communicate.',
    impact: 'Brings the membership journey together in one app, from exploring a plan and starting a trial through payment, renewal, or upgrade. The community layer extends the experience beyond subscription management.',
    architecture: 'Built with Flutter and Dart, with Node.js and MySQL in the documented project stack. The product is structured around member identity and goals, membership lifecycle, QR-code payment and receipts, and member-to-member community features.',
    techStack: ['Dart', 'Flutter', 'Node.js', 'MySQL']
  }
];

async function ensureFeaturedProjectCaseStudies() {
  await db.query(
    `CREATE TABLE IF NOT EXISTS app_migrations (
       name TEXT PRIMARY KEY,
       applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
     )`
  );
  const migration = await db.query(
    'SELECT name FROM app_migrations WHERE name = $1',
    ['featured-project-case-studies-v1']
  );
  if (!migration.rows.length) {
    for (const [displayOrder, project] of featuredProjects.entries()) {
      const existing = await db.query(
        'SELECT id, title FROM projects WHERE LOWER(title) LIKE $1 ORDER BY id ASC LIMIT 1',
        [`%${project.key}%`]
      );

      if (existing.rows[0]) {
        await db.query(
          `UPDATE projects
           SET title = $1,
               description = $2,
               problem_statement = CASE WHEN TRIM(COALESCE(problem_statement, '')) = '' THEN $3 ELSE problem_statement END,
               solution = CASE WHEN TRIM(COALESCE(solution, '')) = '' THEN $4 ELSE solution END,
               impact = CASE WHEN TRIM(COALESCE(impact, '')) = '' THEN $5 ELSE impact END,
               architecture = CASE WHEN TRIM(COALESCE(architecture, '')) = '' THEN $6 ELSE architecture END,
               tech_stack = CASE WHEN TRIM(COALESCE(tech_stack, '')) IN ('', '[]') THEN $7 ELSE tech_stack END,
               display_order = $8,
               is_featured = true,
               is_published = true,
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $9`,
          [
            project.title,
            project.description,
            project.problem,
            project.solution,
            project.impact,
            project.architecture,
            JSON.stringify(project.techStack),
            displayOrder,
            existing.rows[0].id
          ]
        );
        continue;
      }

      await db.query(
        `INSERT INTO projects
         (title, description, tech_stack, problem_statement, solution, impact, architecture,
          display_order, is_featured, is_published)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, true, true)`,
        [
          project.title,
          project.description,
          JSON.stringify(project.techStack),
          project.problem,
          project.solution,
          project.impact,
          project.architecture,
          displayOrder
        ]
      );
    }

    await db.query(
      'INSERT INTO app_migrations (name) VALUES ($1) ON CONFLICT (name) DO NOTHING',
      ['featured-project-case-studies-v1']
    );
  }

  const copyRevision = await db.query(
    'SELECT name FROM app_migrations WHERE name = $1',
    ['featured-project-case-studies-copy-v2']
  );
  if (copyRevision.rows.length) return;

  await db.query(
    `UPDATE projects
     SET description = $1, updated_at = CURRENT_TIMESTAMP
     WHERE LOWER(title) LIKE $2 AND description = $3`,
    [
      featuredProjects[0].description,
      '%recipe mix%',
      'A Flutter recipe-discovery app for finding meals by cuisine, meal type, difficulty, cooking time, or available ingredients. Features Nepali and Himalayan dishes, personalized suggestions, Surprise Me, recently viewed recipes, and an AI Food Coach.'
    ]
  );
  await db.query(
    `UPDATE projects
     SET architecture = $1, updated_at = CURRENT_TIMESTAMP
     WHERE LOWER(title) LIKE $2 AND architecture = $3`,
    [
      featuredProjects[1].architecture,
      '%growlly%',
      'Organized the experience as a progress loop: set a goal, define milestones, build routines, maintain consistency, and review progress. The portfolio does not document a technology stack for this project.'
    ]
  );
  await db.query(
    'INSERT INTO app_migrations (name) VALUES ($1) ON CONFLICT (name) DO NOTHING',
    ['featured-project-case-studies-copy-v2']
  );
}

module.exports = ensureFeaturedProjectCaseStudies;
