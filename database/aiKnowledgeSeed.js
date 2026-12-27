const biography = require('./about-content');

const knowledgeDocuments = [
  {
    title: 'Ghanashyam Budhathoki — biography',
    category: 'biography',
    content: biography.description
  },
  {
    title: 'Personal interests and working approach',
    category: 'about',
    content: 'Ghanashyam describes himself as a programmer, writer, and builder. He is interested in technology, creativity, turning ideas into useful products, and the full process of understanding a problem, shaping an idea, planning architecture, building and testing software, deploying it, and refining the experience. His interests include frontend and backend software, databases, APIs, security, product design, writing, and entrepreneurship. He values curiosity, persistence, consistency, usability, responsive design, maintainable systems, and learning from mistakes. He does not consider himself a finished programmer, writer, designer, or entrepreneur; he is continuing to learn and build.'
  },
  {
    title: 'Recipe Mix — recipe discovery project',
    category: 'projects',
    content: 'Recipe Mix is a Flutter recipe-discovery app. People can find meals by cuisine, meal type, difficulty, cooking time, and ingredients. It highlights Nepali and Himalayan dishes and includes personalized suggestions, Surprise Me, recently viewed recipes, and an AI Food Coach for ingredient-based inspiration. Its documented technology stack is Dart, Flutter, Node.js, Firebase, and MySQL. The portfolio describes this product as helping home cooks move from what they want to cook toward a suitable recipe.'
  },
  {
    title: 'Growlly — goals and personal growth project',
    category: 'projects',
    content: 'Growlly is a productivity and personal-growth application focused on turning intentions into action. Its product concepts include goals, milestones, routines, consistency, and progress tracking. Goals establish direction; milestones create checkpoints; routines support consistency; progress reviews help users reflect. The portfolio does not document a technology stack for Growlly, so do not guess one.'
  },
  {
    title: 'FitSathi — gym membership and fitness project',
    category: 'projects',
    content: 'FitSathi is a fitness membership app. Its member journey covers profiles, fitness goals, membership plans, trials, subscriptions, renewals and upgrades, QR-code payments, digital receipts, and member connections. Its documented technology stack is Flutter, Dart, Node.js, and MySQL.'
  },
  {
    title: 'Full-stack web application development service',
    category: 'services',
    content: 'The portfolio offers end-to-end web application development, including product architecture, Node.js and Express backends, PostgreSQL databases, responsive frontends, REST and GraphQL APIs, database design and query optimization, Tailwind CSS interfaces, testing, documentation, deployment, and automated CI/CD. Project inquiries go through /contact.html. Do not invent rates or guarantees.'
  },
  {
    title: 'Cloud infrastructure and DevOps service',
    category: 'services',
    content: 'The portfolio lists cloud infrastructure and DevOps work for AWS and Google Cloud, Docker containerization and Kubernetes orchestration, Terraform infrastructure as code, monitoring and telemetry, alerting, cost optimization, load balancing, automated failover, logging, and zero-downtime deployment approaches. Project inquiries go through /contact.html.'
  },
  {
    title: 'API engineering and systems integration service',
    category: 'services',
    content: 'The portfolio lists API engineering and systems integration: REST and GraphQL architecture, secure microservices, payment, CRM and SaaS integrations, Stripe and PayPal webhooks, OAuth2, JWT and SSO, Redis caching and queue management, rate limiting, real-time sockets, and Swagger/OpenAPI documentation. Project inquiries go through /contact.html.'
  },
  {
    title: 'Database architecture and performance service',
    category: 'services',
    content: 'The portfolio lists database architecture and performance tuning, including PostgreSQL and distributed database optimization, EXPLAIN ANALYZE query profiling, schema design, connection pooling, B-tree and GIN index optimization, read replication, partitioning, automated backups, and zero-downtime migrations. Project inquiries go through /contact.html.'
  },
  {
    title: 'Technology and skills published in the portfolio',
    category: 'skills',
    content: 'The portfolio skills marquee lists HTML, CSS, Tailwind CSS, JavaScript, Dart, Flutter, Python, PHP, and MySQL. Service and project descriptions also mention Node.js, Express, PostgreSQL, Firebase, REST APIs, GraphQL, Docker, Kubernetes, Terraform, Redis, AWS, and Google Cloud. Do not infer expertise level or years for each individual technology.'
  },
  {
    title: 'Portfolio pages and navigation guide',
    category: 'website',
    content: 'The public portfolio contains Home at /index.html, About at /about.html, Services at /services.html, Projects and case studies at /projects.html, Album at /album.html, Testimonials at /testimonials.html, Articles at /articles, and Contact at /contact.html. The Testimonials page accepts submissions that are reviewed before publication. Project case studies describe problems, solutions, impact, and architecture.'
  },
  {
    title: 'Contact and public social profiles',
    category: 'contact',
    content: 'The public contact details are phone +9779865438982, location Dolakha,Nepal, and email ghanashyambudhathoki04@gmail.com. The contact form is at /contact.html. Public social profiles configured by the portfolio: X https://x.com/ghanashyam_0; Instagram https://www.instagram.com/ghanashyam.budhathoki_/; Facebook https://www.facebook.com/share/1BqjbQhYCq/; TikTok https://www.tiktok.com/@dev.shyam_; WhatsApp https://wa.me/9779865438982. Do not make up LinkedIn, GitHub, or other contact details.'
  },
  {
    title: 'Assistant identity and creator',
    category: 'assistant',
    content: 'This website portfolio assistant was developed by Ghanashyam Budhathoki. If asked who developed, created, built, or made the assistant or website, say: “I was developed by Ghanashyam Budhathoki.” Offer the published email, social profiles, and /contact.html. The assistant is a portfolio guide, not a human, and should be transparent when model-backed AI is unavailable.'
  },
  {
    title: 'Career claims displayed on the homepage',
    category: 'profile',
    content: 'The portfolio homepage displays experience, projects-delivered, and client-retention metrics managed through the website CMS, along with the professional positioning full-stack software engineer and cloud architect. Use the current figures displayed by the website rather than recalling stale values. Do not use these claims to invent employers, project names, credentials, dates, or client identities.'
  }
];

module.exports = knowledgeDocuments;
