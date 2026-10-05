# portfolio

## Frontend styles

Public pages use locally compiled Tailwind utilities. Run `npm run build` after changing utility classes in `public/`; it updates `public/css/tailwind.css` for deployment. The regular application entry points remain `npm start` and `npm run dev`.

## Portfolio content

- Manage projects at `/admin/projects.html`; only published projects appear at `/projects.html`.
- Add optional problem, solution, verified impact, and architecture/trade-off notes to each project to publish a detailed case study. Leave claims blank unless verified.
- The admin settings panel retains PDF résumé management, but résumé download links are not shown on the public site.
- Review testimonial submissions at `/admin/testimonials.html`; submissions remain private until approved and appear on `/testimonials.html` afterward.
- Manage photo uploads, captions, visibility, and display order at `/admin/album.html`; published photos appear in `/album.html`.
- Set project availability and an optional HTTPS discovery-call booking link in `/admin/settings.html`; the availability status appears on the homepage and contact page, and the booking link appears beside the contact form.
- Visitors can optionally request a preferred meeting date and time in their contact inquiry; their submitted date, time, and detected time zone are available in the admin message inbox and detail view. Requests are not confirmed bookings.
- Admins can prepare a reply in the message detail panel and open a prefilled Gmail compose window addressed to the visitor. Review and send the message from Gmail.
- Visitors can switch between light and dark themes from the public navigation. Their choice is saved in the browser.
- Public engagement totals for project links, contact submissions, and booking clicks are available on the admin dashboard. Only aggregate event type, public page path, and timestamp are stored; records older than 30 days are removed during event collection.
- `/robots.txt` and `/sitemap.xml` expose crawl guidance and published article URLs. The homepage renders connected Person, ProfilePage, and WebSite structured data, expertise, canonical, and social preview metadata from current CMS settings. Set `PUBLIC_SITE_URL` (or `SITE_URL`) to the canonical HTTPS site origin in production. Google indexing and ranking are controlled by Google; use Search Console to verify the domain, submit the sitemap, and request recrawling after publishing.
- Recipe Mix, Growlly, and FitSathi are published with visible problem, solution, impact, and architecture case studies. The projects page server-renders a Schema.org `ItemList` for published work, including available case-study context and canonical project anchors.
- Public project and article card images load lazily; scroll effects respect reduced-motion preferences and interactive controls retain keyboard-visible focus.
- Unknown public routes return the branded `404.html` page with an HTTP 404 status.

## AI knowledge and behavior

- Manage the portfolio assistant at `/admin/ai.html`. Add verified portfolio facts and sourced external notes as separate knowledge documents; the server chunks documents and retrieves relevant sections rather than sending the whole library with every question.
- Create prioritized, topic- and condition-scoped response instructions, temporarily disable them, preview drafts, and review saved instruction versions.
- Configure `OPENROUTER_API_KEY` as a server-side environment secret to enable OpenRouter chat completions, semantic embeddings, instruction previews, and optional web search. Without the key, the assistant remains available in keyword-retrieval mode and explicitly indicates the limitation.
- Personal and project claims must be supported by the portfolio knowledge layer. External notes and web results are kept separate and should not be used to fill gaps in personal information.