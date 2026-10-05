const db = require('../config/database');

const DEFAULT_PRIVACY_CONTENT = `
<h2>1. Introduction</h2>
<p>Welcome to the official portfolio and interactive platform of <strong>Ghanashyam Budhathoki</strong> ("we", "our", or "the Platform"), accessible at <a href="https://www.ghanashyambudhathoki.com.np">https://www.ghanashyambudhathoki.com.np</a>. We respect your privacy and are committed to protecting any personal data you share with us. This Privacy Policy details our practices regarding the collection, use, disclosure, and protection of your personal information when you visit our portfolio, register an account, utilize our AI Assistant, or contact us.</p>

<h2>2. Information We Collect</h2>
<p>We collect information in the following ways to deliver high-quality, personalized software engineering experiences:</p>
<ul>
  <li><strong>Account & Profile Information:</strong> When you register or sign in to use advanced portfolio features or save chat history, we collect your name, email address, and an encrypted hash of your password. We never store plain-text passwords.</li>
  <li><strong>AI Chat Conversations & Queries:</strong> When you interact with our AI Assistant, your messages, conversation threads, and feedback are stored to allow persistent chat history across your sessions.</li>
  <li><strong>Contact Form Communications:</strong> When you submit an inquiry through our contact form, we collect your name, email address, subject, message body, and IP address to prevent spam and respond to your inquiry.</li>
  <li><strong>Technical & Usage Data:</strong> We automatically log standard server metadata including your IP address, browser type, device specifications, operating system, referring URLs, and timestamps to maintain security and monitor application performance.</li>
</ul>

<h2>3. Cookies & Session Storage</h2>
<p>We use essential cookies and local storage tokens strictly necessary for platform functionality:</p>
<ul>
  <li><strong>Authentication Tokens (JWT):</strong> Secure JSON Web Tokens stored via HTTP-only cookies or local storage to authenticate your sessions and maintain your signed-in state.</li>
  <li><strong>Preference Cookies:</strong> Local storage settings to preserve your UI theme preferences (such as dark mode) and assistant drawer states.</li>
</ul>
<p>We do not use invasive third-party tracking or advertising cookies.</p>

<h2>4. How We Use Your Information</h2>
<p>Your information is utilized solely for legitimate operational purposes:</p>
<ul>
  <li>To authenticate and manage your user account.</li>
  <li>To provide, maintain, and personalize the AI Assistant and remember your conversation history.</li>
  <li>To reply to your engineering service inquiries and collaboration requests.</li>
  <li>To monitor platform health, diagnose technical anomalies, and defend against malicious attacks or unauthorized access.</li>
</ul>

<h2>5. AI Assistant & Third-Party Service Providers</h2>
<p>To power our conversational AI features, prompts and relevant context are transmitted to secure inference providers, including <strong>OpenRouter</strong> and underlying model providers (e.g., OpenAI). Prompts are processed strictly to generate real-time responses for your session. We do not sell, rent, or monetize your personal conversations or personal information to third-party data brokers or advertisers.</p>

<h2>6. Data Security & Storage</h2>
<p>We enforce rigorous technical safeguards designed to protect your personal data:</p>
<ul>
  <li>All communications are encrypted in transit using Transport Layer Security (HTTPS/TLS).</li>
  <li>User passwords are protected with modern, salted <code>bcrypt</code> cryptographic hashing.</li>
  <li>All database queries are executed using parameterized statements to safeguard against SQL injection vulnerabilities.</li>
  <li>Administrative panels and management APIs are protected behind multi-tier authorization controls.</li>
</ul>

<h2>7. Data Retention & Your Rights</h2>
<p>We retain your personal data and chat history only for as long as your account remains active or as needed to provide our services. You have the right to:</p>
<ul>
  <li>Access and review the personal information we hold about you.</li>
  <li>Request correction of inaccurate or incomplete personal details.</li>
  <li>Request the deletion of your account and associated AI chat conversations.</li>
</ul>
<p>To request data export or deletion, please submit a request via our Contact page or email us directly.</p>

<h2>8. Contact Us</h2>
<p>If you have any questions, concerns, or requests regarding this Privacy Policy, please reach out to:</p>
<p>
  <strong>Ghanashyam Budhathoki</strong><br>
  Email: <a href="mailto:ghanashyambudhathoki04@gmail.com">ghanashyambudhathoki04@gmail.com</a><br>
  Website: <a href="https://www.ghanashyambudhathoki.com.np">https://www.ghanashyambudhathoki.com.np</a>
</p>
`;

const DEFAULT_TERMS_CONTENT = `
<h2>1. Agreement to Terms</h2>
<p>By accessing or using the website, applications, AI assistant, and related services provided by <strong>Ghanashyam Budhathoki</strong> ("we", "us", or "the Platform") at <a href="https://www.ghanashyambudhathoki.com.np">https://www.ghanashyambudhathoki.com.np</a>, you acknowledge that you have read, understood, and agree to be bound by these Terms of Usage ("Terms"). If you do not agree to these Terms, you must discontinue your use of the Platform immediately.</p>

<h2>2. Intellectual Property Rights</h2>
<p>Unless expressly stated otherwise, all content on this website—including software architecture diagrams, source code demonstrations, articles, case studies, graphic user interfaces, brand assets, and textual content—is the proprietary intellectual property of Ghanashyam Budhathoki and is protected by applicable copyright, trademark, and intellectual property laws.</p>
<p>You may view, read, and bookmark content for personal, non-commercial evaluation. Reproduction, modification, redistribution, or commercial exploitation without prior written consent is strictly prohibited.</p>

<h2>3. User Accounts & Responsibilities</h2>
<p>When you create an account to access interactive features or persistent AI chat history:</p>
<ul>
  <li>You must provide accurate, current, and complete registration information.</li>
  <li>You are solely responsible for maintaining the confidentiality of your login credentials.</li>
  <li>You agree to notify us immediately of any unauthorized use or security compromise of your account.</li>
  <li>We reserve the right to suspend or terminate accounts that violate these Terms or engage in abusive conduct.</li>
</ul>

<h2>4. Acceptable Use Policy</h2>
<p>You agree not to engage in any of the following prohibited activities:</p>
<ul>
  <li>Attempting to probe, scan, or breach the vulnerability of our servers, APIs, or database systems.</li>
  <li>Deploying automated scripts, bots, spiders, or scrapers to harvest data or flood endpoints with unreasonable traffic loads.</li>
  <li>Submitting harmful code, viruses, trojans, or malicious payloads through forms or chat inputs.</li>
  <li>Using the AI Assistant to generate, transmit, or solicit harmful, abusive, harassing, defamatory, or unlawful material.</li>
  <li>Attempting prompt injections or adversarial attacks designed to compromise the AI assistant or reveal internal system instructions.</li>
</ul>

<h2>5. AI Assistant Disclaimer</h2>
<p>The AI Assistant provided on this platform is designed as an interactive guide to showcase portfolio projects, technical expertise, and engineering insights. You acknowledge that:</p>
<ul>
  <li>AI responses are generated dynamically using large language model inference and may occasionally contain approximations or discrepancies.</li>
  <li>Information provided by the assistant regarding availability, timelines, pricing, or technical recommendations should be formally confirmed with Ghanashyam Budhathoki directly before relying on it for contractual or business decisions.</li>
  <li>The AI Assistant is provided on an "as-is" and "as-available" basis without warranties of any kind.</li>
</ul>

<h2>6. Limitation of Liability</h2>
<p>To the maximum extent permitted by applicable law, Ghanashyam Budhathoki and contributors shall not be liable for any indirect, incidental, special, consequential, or punitive damages—including loss of profits, data, goodwill, or system downtime—arising out of or connected with your access to, use of, or inability to use the Platform.</p>

<h2>7. External Links & Third-Party Services</h2>
<p>Our portfolio may contain links to third-party websites (such as GitHub, LinkedIn, Twitter/X, live client deployments, or external articles). We do not control or endorse the content or practices of these external sites and accept no responsibility for their operations or privacy policies.</p>

<h2>8. Modifications to Terms</h2>
<p>We reserve the right to modify or replace these Terms at any time to reflect software updates, legal requirements, or evolving service features. Any modifications will become effective immediately upon posting to this page with an updated revision date. Your continued use of the Platform after such changes constitutes acceptance of the new Terms.</p>

<h2>9. Contact & Inquiries</h2>
<p>For inquiries, questions regarding these Terms, or licensing requests, please contact:</p>
<p>
  <strong>Ghanashyam Budhathoki</strong><br>
  Full-Stack Software Engineer<br>
  Email: <a href="mailto:ghanashyambudhathoki04@gmail.com">ghanashyambudhathoki04@gmail.com</a><br>
  Website: <a href="https://www.ghanashyambudhathoki.com.np">https://www.ghanashyambudhathoki.com.np</a>
</p>
`;

async function ensureLegalSchema() {
  const dbType = db.getDbType();
  const isPostgres = dbType === 'postgres';

  if (isPostgres) {
    await db.query(`
      CREATE TABLE IF NOT EXISTS legal_pages (
        id SERIAL PRIMARY KEY,
        slug VARCHAR(100) NOT NULL UNIQUE,
        title VARCHAR(255) NOT NULL,
        summary VARCHAR(500),
        content TEXT NOT NULL,
        meta_title VARCHAR(255),
        meta_description VARCHAR(500),
        last_updated_by VARCHAR(100) DEFAULT 'admin',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await db.query(`
      CREATE INDEX IF NOT EXISTS idx_legal_pages_slug ON legal_pages(slug)
    `);
  } else {
    await db.query(`
      CREATE TABLE IF NOT EXISTS legal_pages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        slug TEXT NOT NULL UNIQUE,
        title TEXT NOT NULL,
        summary TEXT,
        content TEXT NOT NULL,
        meta_title TEXT,
        meta_description TEXT,
        last_updated_by TEXT DEFAULT 'admin',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await db.query(`
      CREATE INDEX IF NOT EXISTS idx_legal_pages_slug ON legal_pages(slug)
    `);
  }

  // Seed default pages if not present
  const privacyCheck = await db.query('SELECT id FROM legal_pages WHERE slug = $1', ['privacy-policy']);
  if (privacyCheck.rows.length === 0) {
    await db.query(
      `INSERT INTO legal_pages (slug, title, summary, content, meta_title, meta_description, last_updated_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        'privacy-policy',
        'Privacy Policy',
        'Learn how Ghanashyam Budhathoki collects, protects, and handles your personal data, user accounts, and AI chat interactions.',
        DEFAULT_PRIVACY_CONTENT.trim(),
        'Privacy Policy | Ghanashyam Budhathoki',
        'Official Privacy Policy for Ghanashyam Budhathoki portfolio platform, AI assistant interactions, and account management.',
        'system'
      ]
    );
  }

  const termsCheck = await db.query('SELECT id FROM legal_pages WHERE slug = $1', ['terms-of-use']);
  if (termsCheck.rows.length === 0) {
    await db.query(
      `INSERT INTO legal_pages (slug, title, summary, content, meta_title, meta_description, last_updated_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        'terms-of-use',
        'Terms of Usage',
        'Terms and conditions governing the access and use of Ghanashyam Budhathoki portfolio website, APIs, and AI Assistant.',
        DEFAULT_TERMS_CONTENT.trim(),
        'Terms of Usage | Ghanashyam Budhathoki',
        'Terms and conditions for utilizing Ghanashyam Budhathoki portfolio platform, code demonstrations, and AI assistant.',
        'system'
      ]
    );
  }
}

module.exports = ensureLegalSchema;
