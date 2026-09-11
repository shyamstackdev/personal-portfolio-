# Production-Ready CMS Website & Admin Panel

A modern, fast, responsive portfolio and CMS web application built with **HTML5, Vanilla JavaScript, Tailwind CSS, Node.js, Express.js, and PostgreSQL**.

---

## 🌟 Key Features

### 1. Public Frontend
- **Dynamic Homepage**: Hero section, services preview, personal about bio & statistics, featured technical blogs, contact CTA banner, and dynamic footer.
- **Services Directory**: Detailed service capabilities, deliverable checklists, and contact inquiry links.
- **CMS Blog System**:
  - Search, category filter pills, tag explorer, and pagination.
  - **Dynamic Genuine Database View Counter**: Increment protected with fingerprint/IP cool-down window.
  - **Social Sharing**: One-click sharing for Twitter/X, LinkedIn, Facebook, WhatsApp, and Copy Link.
  - **Dynamic SEO & Open Graph Tags**: Automatically generated social cards and metadata.
  - **Comment System**: Public submissions default to `pending` status; only admin-approved comments appear publicly.
- **Contact Inquiries**: Validated form with direct database storage and status tracking.

### 2. Admin Console & CMS
- **Secure Authentication**: Hashed passwords with bcrypt, HTTP-only cookie JWT session, brute-force rate limiting, and protected endpoints.
- **Admin Dashboard**: Live statistics (Total Blogs, Views, Pending Comments, Unread Messages, Active Services), Top Viewed Blogs leaderboard, recent comments with quick moderation, and recent contact inquiries.
- **Blog Management**: Full CRUD, draft/published/unpublished workflow, auto-slug generator, rich content editor, featured image upload, tags, and custom SEO metadata.
- **Comment Moderation**: Filter tabs (`All`, `Pending`, `Approved`, `Rejected`, `Spam`), search, single-click approve/reject/spam, and bulk actions.
- **Service Management**: Drag/order configuration, deliverable repeater, image upload, and active toggle.
- **Contact Inbox**: Message preview modal, mark read/unread, and direct mailto reply.
- **Homepage CMS Editor**: Change hero headlines, descriptions, images, CTAs, about text, metrics, and section titles without touching code.
- **Global Website Settings**: Manage site name, logo, phone, email, address, social links, footer, and admin credentials.

---

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment (.env)
```env
PORT=3000
NODE_ENV=development
JWT_SECRET=super_secret_jwt_key_here
COOKIE_SECRET=cms_cookie_secret_here

# PostgreSQL Configuration:
# Either provide a complete connection string:
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/portfolio_cms

# Or individual parameters:
PGHOST=localhost
PGPORT=5432
PGUSER=postgres
PGPASSWORD=postgres
PGDATABASE=portfolio_cms
```

### 3. Seed Database & Start Server
```bash
# Seed initial admin user and sample content
node database/seed.js

# Start server
npm start
# or with auto-restart:
npm run dev
```

### 4. Open in Browser
- **Public Website**: [http://localhost:3000](http://localhost:3000)
- **Admin Console**: [http://localhost:3000/admin](http://localhost:3000/admin)

---

## 🔐 Default Admin Account
- **Email**: `admin@portfolio.com`
- **Password**: `Admin@123456`
*(Can be updated directly inside Admin Console → Website Settings → Administrator Security)*

---

## 🗄️ Database Architecture
- Primary schema defined in `database/schema.sql`.
- Supported natively on **PostgreSQL** with connection pooling (`pg.Pool`).
- Includes an intelligent zero-downtime development fallback to persistent embedded SQLite (`data/cms.db`) if local PostgreSQL service is temporarily offline, allowing immediate testing out of the box.

---

## 🧪 Running Automated Tests
```bash
npm run test:api
```
All 10 integration test suites verify endpoints, anti-cheat view counters, comment moderation workflows, and route security.
