# Personal Portfolio & CMS Platform

A full-stack personal portfolio, technical writing hub, AI portfolio assistant, and headless-style admin CMS built with **Node.js**, **Express 5**, **PostgreSQL** (with automatic SQLite fallback for local development), and **Tailwind CSS**.

Designed for performance, clean typography, strong SEO/AI discoverability, and zero-friction deployment on **Vercel**.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Available Scripts](#available-scripts)
- [Deployment (Vercel)](#deployment-vercel)
- [Testing](#testing)
- [License](#license)

---

## Features

### Public Portfolio Site
- **Dynamic CMS-Driven Pages**: Homepage, About, Now (`/now`), Services, Projects, Photo Album, Testimonials, Technical Articles (`/articles`), Contact, Help (`/help`), Privacy Policy (`/privacy`), and Terms of Use (`/terms`).
- **Project Case Studies**: Published projects support structured problem, solution, verified impact, and architecture/trade-off notes, with persistent database-backed cover image uploads or external HTTP/HTTPS URLs.
- **Homepage Banner Slideshow**: Supports up to 10 reorderable banner images with swipe controls, auto-rotation, and automatic Open Graph / Twitter preview metadata from the lead image.
- **Dark / Light Theme**: Persistent visitor theme toggle saved in the browser.
- **Progressive Web App (PWA)**: Installable web app manifest, icons, service worker, and install prompt.
- **SEO & AI Discoverability**: Dynamic `/robots.txt`, `/sitemap.xml`, Schema.org JSON-LD structured data (`Person`, `ProfilePage`, `WebSite`, `ItemList`), and an AI-readable `/llms.txt` guide.
- **Custom 404 Page**: Branded `404.html` served with HTTP `404` status for unknown public routes.

### AI Portfolio Assistant (`/chat`)
- **RAG Knowledge Layer**: Separate internal portfolio facts and sourced external notes, chunked and retrieved per query so prompts stay focused and grounded.
- **OpenRouter Integration**: Optional server-side `OPENROUTER_API_KEY` enables LLM chat completions, semantic embeddings, instruction previews, and web search with citations. Without the key, the assistant gracefully falls back to keyword retrieval mode.
- **User Accounts & Personal Knowledge**: Signed-in users can pin conversations, save language/mode preferences, upload **PDF, DOCX, and XLSX** documents for private per-account context, and attach **JPG/PNG/WebP** images for visual understanding.
- **Quick Actions & Modes**: Summarize, explain, translate, improve text, fix code, enhance prompts, Study Mode, answer regeneration, and Web Speech API read-aloud replies.

### Admin CMS Dashboard (`/admin`)
- **Content Management**: Manage homepage introductions, page headings/badges, legal documents, projects, engineering services, photo album uploads, testimonials, and pinned/draft blog articles.
- **Private Inbox & Moderation**: Review contact inquiries (including optional preferred meeting date/time and detected time zone) and article comments with private admin-only notes/replies that are never exposed publicly.
- **AI Control Center (`/admin/ai.html`)**: Manage knowledge documents, prioritized/topic-scoped response instructions, temporary disable toggles, draft previews, and saved instruction versions.
- **User Management & Analytics**: Manage registered users and view aggregate engagement totals (project link clicks, contact submissions, booking clicks) with automatic 30-day retention pruning.

### Security & Reliability
- `helmet` HTTP security headers, `cors`, `cookie-parser`, JWT authentication (`jsonwebtoken`), password hashing (`bcryptjs`), input validation (`validator`), and rate limiting (`express-rate-limit`).
- Graceful PostgreSQL → SQLite (`node:sqlite`) fallback when PostgreSQL is not running locally.
- Cookie consent gate and human verification barrier on public interactions.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Runtime & Framework** | Node.js `22.x`, Express `5` |
| **Database** | PostgreSQL (`pg`) with automatic SQLite (`node:sqlite`) fallback |
| **Auth & Security** | JWT, `bcryptjs`, `helmet`, `cors`, `express-rate-limit`, `validator` |
| **Frontend Styling** | Tailwind CSS `3` (compiled locally), custom CSS, vanilla JavaScript |
| **AI & File Processing** | OpenRouter API (optional), `multer`, `pdf-parse`, `fflate` |
| **Deployment** | Vercel Serverless Functions (`api/index.js`, `vercel.json`) |

---

## Project Structure

```text
├── admin/              # Admin CMS HTML, CSS, and client-side JS
├── api/                # Vercel serverless entry point (index.js)
├── config/             # Database connection & SQLite fallback logic
├── controllers/        # Express route controllers
├── database/           # SQL schema, seeders, and automatic migrations
├── middleware/         # Auth, rate limiting, uploads, and error handling
├── public/             # Public HTML pages, compiled Tailwind CSS, JS, PWA assets, llms.txt
├── routes/             # API route definitions
├── services/           # Document text extraction & helper services
├── test/               # API and chat system test suites
├── server.js           # Express application entry point
├── tailwind.config.js  # Tailwind CSS configuration
└── vercel.json         # Vercel deployment routing configuration
```

---

## Getting Started

### Prerequisites
- **Node.js** `22.x` (required for built-in `node:sqlite` fallback if not using PostgreSQL)
- **PostgreSQL** (recommended for production; optional locally)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/shyamstackdev/personal-portfolio-.git
   cd personal-portfolio-
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   Update `.env` with your database credentials and secrets (see [Environment Variables](#environment-variables)).

4. **Build frontend styles**
   ```bash
   npm run build
   ```

5. **Run the development server**
   ```bash
   npm run dev
   ```
   The app will start on `http://localhost:3000`.

---

## Environment Variables

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | No | Server port (defaults to `3000`). |
| `NODE_ENV` | No | `development` or `production`. |
| `JWT_SECRET` | Yes (prod) | Secret key used to sign authentication JWTs. |
| `COOKIE_SECRET` | Yes (prod) | Secret used to sign cookies. |
| `DATABASE_URL` | No* | Full PostgreSQL connection string (`NEON_DATABASE_URL` is also supported). |
| `PGHOST` / `PGPORT` / `PGUSER` / `PGPASSWORD` / `PGDATABASE` | No* | Individual PostgreSQL connection parameters if `DATABASE_URL` is not set. |
| `OPENROUTER_API_KEY` | No | Enables OpenRouter chat completions, embeddings, previews, and web search. |
| `PUBLIC_SITE_URL` | No | Canonical HTTPS site origin for SEO metadata, `robots.txt`, and `sitemap.xml` (`SITE_URL` also supported). |

\* When PostgreSQL is unreachable locally, the server automatically falls back to a local SQLite database at `data/cms.db` (or `/tmp/portfolio-data/cms.db` on Vercel).

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm start` | Start the production server (`node server.js`). |
| `npm run dev` | Start the server in watch mode (`node --watch server.js`). |
| `npm run build` | Compile and minify Tailwind CSS to `public/css/tailwind.css`. |
| `npm run build:css` | Run the Tailwind CSS build script directly. |
| `npm test` | Run the API test suite (`node test/api.test.js`). |

---

## Deployment (Vercel)

This project is pre-configured for Vercel via `vercel.json` and `api/index.js`:

1. Import the repository into [Vercel](https://vercel.com/).
2. Add your production environment variables (`DATABASE_URL` or `NEON_DATABASE_URL`, `JWT_SECRET`, `COOKIE_SECRET`, `PUBLIC_SITE_URL`, and optionally `OPENROUTER_API_KEY`) in **Project Settings → Environment Variables**.
3. Deploy. All routes are handled by the serverless Express app at `api/index.js`.

> **Tip**: Run `npm run build` before committing changes to Tailwind utility classes in `public/` so `public/css/tailwind.css` stays up to date.

---

## Testing

Run the automated test suite with:

```bash
npm test
```

---

## License

This project is licensed under the [MIT License](LICENSE).
