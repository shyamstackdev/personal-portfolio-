const http = require('http');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { strFromU8, strToU8, unzipSync, zipSync } = require('fflate');
const { app, startServer } = require('../server');
const db = require('../config/database');

let server;
let baseUrl;
let adminToken = '';
let testBlogId = null;
let testBlogSlug = '';
let submittedCommentId = null;
let submittedTestimonialId = null;
let createdAdminTestimonialId = null;
let createdProjectId = null;
let createdAlbumPhotoId = null;
let submittedContactId = null;
let createdResumeAssetId = null;
let createdShareImageAssetId = null;
let createdSecondShareImageAssetId = null;
const testVisitorKeys = [];

async function request(method, path, body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, baseUrl);
    const options = {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...headers
      }
    };

    if (adminToken && !headers['Authorization']) {
      options.headers['Authorization'] = `Bearer ${adminToken}`;
    }

    const req = http.request(url, options, (res) => {
      let data = '';
      res.on('data', chunk => (data += chunk));
      res.on('end', () => {
        let json = null;
        try {
          json = JSON.parse(data);
        } catch {
          json = data;
        }
        resolve({ status: res.statusCode, body: json, headers: res.headers });
      });
    });

    req.on('error', reject);

    if (body) {
      req.write(Buffer.isBuffer(body) || typeof body === 'string' ? body : JSON.stringify(body));
    }
    req.end();
  });
}

async function requestBuffer(method, path, headers = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, baseUrl);
    const requestHeaders = { ...headers };
    if (adminToken && !requestHeaders.Authorization) {
      requestHeaders.Authorization = `Bearer ${adminToken}`;
    }
    const req = http.request(url, { method, headers: requestHeaders }, response => {
      const chunks = [];
      response.on('data', chunk => chunks.push(chunk));
      response.on('end', () => resolve({
        status: response.statusCode,
        headers: response.headers,
        body: Buffer.concat(chunks)
      }));
    });
    req.on('error', reject);
    req.end();
  });
}

function multipartFile(fieldName, fileName, contentType, fileData, boundary) {
  return Buffer.concat([
    Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${fieldName}"; filename="${fileName}"\r\nContent-Type: ${contentType}\r\n\r\n`),
    fileData,
    Buffer.from(`\r\n--${boundary}--\r\n`)
  ]);
}

function assert(condition, message) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${message}`);
    process.exit(1);
  }
  console.log(`  ✅ ${message}`);
}

async function runTests() {
  console.log('🧪 Starting Full CMS API Integration Test Suite...\n');

  // Start temporary test server
  server = await startServer();
  if (!server.listening) {
    await new Promise((resolve, reject) => {
      server.once('listening', resolve);
      server.once('error', reject);
    });
  }
  const address = server.address();
  baseUrl = `http://localhost:${address.port}`;
  console.log(`🌐 Test server listening on ${baseUrl}\n`);

  try {
    const adminGuide = await request('GET', '/admin-guide');
    assert(adminGuide.status === 404, 'Administrator guide is no longer publicly served');
    const legacyAdminGuide = await request('GET', '/admin-guide.html');
    assert(legacyAdminGuide.status === 404, 'Legacy administrator guide URL is no longer served');

    const robots = await request('GET', '/robots.txt');
    assert(robots.status === 200 && robots.body.includes('/sitemap.xml'), 'Robots file advertises the sitemap');
    assert(robots.body.includes('Disallow: /admin/'), 'Robots file excludes the admin area');
    const sitemap = await request('GET', '/sitemap.xml');
    assert(
      sitemap.status === 200 && sitemap.body.includes('<urlset') && sitemap.body.includes('/now'),
      'XML sitemap includes the public Now page'
    );
    const pwaManifest = await request('GET', '/manifest.webmanifest');
    assert(
      pwaManifest.status === 200
        && pwaManifest.body.display === 'standalone'
        && pwaManifest.body.icons.some(icon => icon.sizes === '192x192')
        && pwaManifest.body.icons.some(icon => icon.sizes === '512x512'),
      'PWA manifest provides standalone display and required icon sizes'
    );
    const serviceWorker = await requestBuffer('GET', '/service-worker.js');
    assert(
      serviceWorker.status === 200 && serviceWorker.body.toString().includes('portfolio-shell-v4'),
      'Updated PWA shell cache is served from the site root'
    );
    const cookieGateScript = await requestBuffer('GET', '/js/cookie-gate.js');
    const cookieGateStyles = await requestBuffer('GET', '/css/cookie-gate.css');
    const cookieGateSource = cookieGateScript.body.toString();
    assert(
      cookieGateScript.status === 200
        && (cookieGateSource.match(/id="btnCloseGate"/g) || []).length === 1
        && cookieGateSource.includes('isManageMode ? `<button id="btnCloseGate"')
        && !cookieGateSource.includes('SESSION_DISMISSAL_KEY')
        && !cookieGateSource.includes('hasDismissedGateThisSession')
        && cookieGateSource.includes('if (!isCaptchaSolved && !isManageMode)'),
      'Only saved preferences can be closed; new visitors must verify and consent'
    );
    assert(
      cookieGateStyles.status === 200
        && cookieGateStyles.body.toString().includes('100dvh')
        && cookieGateStyles.body.toString().includes('overflow-wrap: anywhere'),
      'Cookie gate content can scroll and wrap on small screens'
    );
    assert(
      cookieGateScript.status === 200
        && cookieGateSource.includes('enableGateCardDragging')
        && cookieGateSource.includes('setPointerCapture')
        && cookieGateSource.includes('Drag to move')
        && cookieGateSource.includes('chatPrivacyControl')
        && cookieGateStyles.body.toString().includes('touch-action: none'),
      'Cookie consent panel can be repositioned by touch or pointer without leaving the viewport'
    );
    const chatPage = await request('GET', '/chat.html');
    assert(
      chatPage.status === 200
        && chatPage.body.includes('id="assistantMode"')
        && chatPage.body.includes('id="chatPrivacyControl"')
        && chatPage.body.includes('Recruiter Copilot')
        && !chatPage.body.includes('btnVoiceInput')
        && !chatPage.body.includes('fa-microphone'),
      'Chat offers Recruiter Copilot and no longer shows a microphone input'
    );
    const homepageGate = await request('GET', '/');
    assert(
      homepageGate.status === 200
        && !homepageGate.body.includes('homepage-banner-gated')
        && !homepageGate.body.includes('body > :not(#main-content)')
        && homepageGate.body.includes('id="homepage-display-banner-section"')
        && homepageGate.body.includes('Building High-Performance Web Applications'),
      'Homepage content is visible without waiting for the optional featured banner'
    );
    const nowPage = await request('GET', '/now');
    assert(nowPage.status === 200 && nowPage.body.includes('What I’m up to now'), 'Now page is served at /now');
    const pageIntroductionScript = await requestBuffer('GET', '/js/page-introductions.js');
    assert(
      pageIntroductionScript.status === 200
        && pageIntroductionScript.body.toString().includes('/api/settings/page-introductions')
        && pageIntroductionScript.body.toString().includes('/api/legal/'),
      'Page introductions load from the public CMS and legal-page APIs'
    );
    const introPages = [
      ['/about.html', 'about'],
      ['/now', 'now'],
      ['/services.html', 'services'],
      ['/projects.html', 'projects'],
      ['/album.html', 'album'],
      ['/testimonials.html', 'testimonials'],
      ['/articles', 'articles'],
      ['/contact.html', 'contact'],
      ['/privacy', 'privacy-policy'],
      ['/terms', 'terms-of-use']
    ];
    const introPageResults = await Promise.all(introPages.map(([url]) => request('GET', url)));
    assert(
      introPageResults.every((page, index) => page.status === 200
        && page.body.includes(`data-page-intro="${introPages[index][1]}"`)
        && page.body.includes('data-page-intro-title')
        && page.body.includes('data-page-intro-description')
        && page.body.includes('/js/page-introductions.js')),
      'All listed pages load their editable title and description introductions'
    );
    const pageContentAdminPage = await request('GET', '/admin/page-content.html');
    assert(
      pageContentAdminPage.status === 200
        && pageContentAdminPage.body.includes('/admin/homepage.html')
        && pageContentAdminPage.body.includes('/admin/legal.html'),
      'Page introduction editor links to the existing homepage and legal editors'
    );
    const nowScript = await requestBuffer('GET', '/js/now.js');
    assert(
      nowScript.status === 200 && nowScript.body.toString().includes('/api/settings/now'),
      'Now page loads its published content from the public settings API'
    );
    const homepageCarouselScript = await requestBuffer('GET', '/js/home.js');
    assert(
      homepageCarouselScript.status === 200
        && homepageCarouselScript.body.toString().includes('pointerup')
        && homepageCarouselScript.body.toString().includes('setInterval')
        && homepageCarouselScript.body.toString().includes('5000'),
      'Homepage banner slideshow supports touch swipes and automatic rotation'
    );
    const pwaIcon = await requestBuffer('GET', '/pwa-icon-192.png');
    assert(pwaIcon.status === 200 && pwaIcon.headers['content-type'].includes('image/png'), 'PWA install icon is served as PNG');

    // 1. Health Check
    console.log('--- 1. Health & Configuration ---');
    const health = await request('GET', '/api/health');
    assert(health.status === 200, 'Health check returns 200 OK');
    assert(health.body.status === 'ok', 'Status is ok');

    // AI assistant uses seeded, retrieved portfolio knowledge before model activation.
    const aiStatus = await request('GET', '/api/ai/status');
    assert(
      aiStatus.status === 200
        && typeof aiStatus.body.data.available === 'boolean'
        && aiStatus.body.data.provider === 'OpenRouter',
      'AI endpoint reports OpenRouter configuration and availability'
    );
    const identityOpenRouterKey = process.env.OPENROUTER_API_KEY;
    delete process.env.OPENROUTER_API_KEY;
    const assistantIdentity = await request('POST', '/api/ai/chat', { question: 'Who developed this bot?' });
    if (identityOpenRouterKey === undefined) delete process.env.OPENROUTER_API_KEY;
    else process.env.OPENROUTER_API_KEY = identityOpenRouterKey;
    assert(assistantIdentity.status === 200, 'AI assistant answers a public knowledge question');
    assert(assistantIdentity.body.data.answer.includes('Ghanashyam Budhathoki'), 'AI assistant grounds its developer attribution in portfolio knowledge');
    assert(assistantIdentity.body.data.sources.length > 0, 'AI assistant returns sources for retrieved knowledge');
    assert(assistantIdentity.body.data.sources[0].title === 'Assistant identity and creator', 'AI retrieval ranks the directly relevant identity note first');
    assert(
      assistantIdentity.body.data.sources.length === new Set(assistantIdentity.body.data.sources.map(source => source.title)).size,
      'AI assistant deduplicates citations for chunks from the same knowledge document'
    );
    const guestOpenRouterKey = process.env.OPENROUTER_API_KEY;
    let unconfiguredGuestChat;
    try {
      process.env.OPENROUTER_API_KEY = '   ';
      unconfiguredGuestChat = await request('POST', '/api/guest/chat', { message: 'Hello' });
    } finally {
      if (guestOpenRouterKey === undefined) delete process.env.OPENROUTER_API_KEY;
      else process.env.OPENROUTER_API_KEY = guestOpenRouterKey;
    }
    assert(
      unconfiguredGuestChat.status === 503
        && unconfiguredGuestChat.body.message.includes('not configured'),
      'Guest chat rejects empty or whitespace-only OpenRouter keys before streaming'
    );

    const previousOpenRouterKey = process.env.OPENROUTER_API_KEY;
    const previousFetch = global.fetch;
    const providerRequests = [];
    process.env.OPENROUTER_API_KEY = 'test-openrouter-key';
    global.fetch = async (url, options) => {
      providerRequests.push({ url, options, body: JSON.parse(options.body) });
      const body = String(url).endsWith('/embeddings')
        ? { data: [{ embedding: [1, 0] }] }
        : {
            choices: [{
              message: {
                content: 'Mock OpenRouter response grounded in the portfolio.',
                annotations: [{
                  type: 'url_citation',
                  url_citation: { title: 'External reference', url: 'https://example.com/reference' }
                }]
              }
            }]
          };
      return { ok: true, status: 200, json: async () => body };
    };
    let openRouterChat;
    try {
      openRouterChat = await request('POST', '/api/ai/chat', { question: 'Who developed this bot?' });
    } finally {
      global.fetch = previousFetch;
      if (previousOpenRouterKey === undefined) delete process.env.OPENROUTER_API_KEY;
      else process.env.OPENROUTER_API_KEY = previousOpenRouterKey;
    }
    assert(openRouterChat.status === 200 && openRouterChat.body.data.answer.includes('Mock OpenRouter'), 'Assistant uses OpenRouter chat completions when configured');
    assert(providerRequests[0].url.endsWith('/embeddings'), 'Assistant sends semantic retrieval embeddings through OpenRouter');
    assert(providerRequests[1].url.endsWith('/chat/completions'), 'Assistant generates responses through OpenRouter chat completions');
    assert(providerRequests[1].options.headers.Authorization === 'Bearer test-openrouter-key', 'OpenRouter API key is sent only in the authorization header');
    assert(providerRequests[1].body.model.startsWith('openai/'), 'OpenRouter uses a provider-qualified model identifier');
    assert(providerRequests[1].body.plugins.some(plugin => plugin.id === 'web'), 'OpenRouter web search is configured through its web plugin');
    assert(openRouterChat.body.data.sources.some(source => source.url === 'https://example.com/reference'), 'OpenRouter web citations are returned to visitors');

    const streamProviderRequests = [];
    process.env.OPENROUTER_API_KEY = 'test-openrouter-key';
    global.fetch = async (url, options) => {
      streamProviderRequests.push({ url, options });
      if (String(url).endsWith('/embeddings')) {
        return { ok: true, status: 200, json: async () => ({ data: [{ embedding: [1, 0] }] }) };
      }
      return {
        ok: false,
        status: 401,
        json: async () => ({ error: { message: 'Missing Authentication header' } })
      };
    };
    let failedGuestStream;
    try {
      failedGuestStream = await request('POST', '/api/guest/chat', { message: 'Hello' });
    } finally {
      global.fetch = previousFetch;
      if (previousOpenRouterKey === undefined) delete process.env.OPENROUTER_API_KEY;
      else process.env.OPENROUTER_API_KEY = previousOpenRouterKey;
    }
    assert(
      failedGuestStream.status === 200
        && failedGuestStream.body.includes('The assistant could not generate a response')
        && !failedGuestStream.body.includes('Missing Authentication header'),
      'Guest chat hides upstream authentication details and shows a safe retry message'
    );
    assert(
      streamProviderRequests.every(({ options }) => options.headers.Authorization === 'Bearer test-openrouter-key'),
      'Guest streaming requests send the configured key in the authorization header'
    );

    const localizedStreamRequests = [];
    process.env.OPENROUTER_API_KEY = 'test-openrouter-key';
    global.fetch = async (url, options) => {
      const body = JSON.parse(options.body);
      localizedStreamRequests.push({ url, options, body });
      if (String(url).endsWith('/embeddings')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ data: body.input.map(() => ({ embedding: [1, 0] })) })
        };
      }
      const stream = [
        `data: ${JSON.stringify({
          choices: [{
            delta: {
              content: 'नमस्ते।',
              annotations: [{
                type: 'url_citation',
                url_citation: { title: 'Project reference', url: 'https://example.com/project' }
              }, {
                type: 'url_citation',
                url_citation: { title: 'Unsafe link', url: 'javascript:alert(1)' }
              }]
            }
          }]
        })}\n\n`,
        'data: [DONE]\n\n'
      ];
      const streamBuffer = Buffer.from(stream.join(''));
      return {
        ok: true,
        status: 200,
        body: {
          async *[Symbol.asyncIterator]() {
            for (let index = 0; index < streamBuffer.length; index += 13) {
              yield streamBuffer.subarray(index, index + 13);
            }
          }
        }
      };
    };
    let localizedGuestStream;
    try {
      localizedGuestStream = await request('POST', '/api/guest/chat', {
        message: 'यो परियोजनाबारे बताउनुहोस्',
        language: 'ne',
        mode: 'recruiter'
      });
    } finally {
      global.fetch = previousFetch;
      if (previousOpenRouterKey === undefined) delete process.env.OPENROUTER_API_KEY;
      else process.env.OPENROUTER_API_KEY = previousOpenRouterKey;
    }
    const localizedCompletionRequest = localizedStreamRequests.find(({ url }) => String(url).endsWith('/chat/completions'));
    assert(
      localizedCompletionRequest?.body.messages[0].content.includes('Nepali'),
      'Guest chat instructs the AI to reply in the selected language'
    );
    assert(
      localizedCompletionRequest?.body.messages[0].content.includes('Recruiter Copilot')
        && localizedCompletionRequest.body.messages[0].content.includes('Never invent employers'),
      'Recruiter Copilot uses evidence-based career guidance without inventing candidate credentials'
    );
    assert(
      localizedGuestStream.status === 200
        && localizedGuestStream.body.includes('https://example.com/project')
        && !localizedGuestStream.body.includes('javascript:alert(1)')
        && localizedGuestStream.body.includes('"done":true'),
      'Guest chat returns completed answers with safe citation metadata'
    );

    const removedImageGeneration = await request('POST', '/api/guest/images', {
      prompt: 'Create a picture'
    });
    assert(removedImageGeneration.status === 404, 'Image generation endpoint has been removed');

    const unauthAiAdmin = await request('GET', '/api/admin/ai');
    assert(unauthAiAdmin.status === 401, 'AI control-center data requires admin authentication');

    // 2. Settings & Homepage Content
    console.log('\n--- 2. CMS Settings & Content ---');
    const settings = await request('GET', '/api/settings');
    assert(settings.status === 200, 'Settings endpoint returns 200');
    assert(settings.body.data.site_name, 'Site name is populated from database');
    const publicIntroductions = await request('GET', '/api/settings/page-introductions');
    assert(
      publicIntroductions.status === 200
        && publicIntroductions.body.data.some(page => page.page_key === 'services'
          && page.title === 'Engineering for real-world products'
          && page.description.includes('reliable delivery')),
      'Public page-introduction API returns seeded editable copy, including the Services introduction'
    );
    const unauthenticatedIntroductionUpdate = await request(
      'PUT',
      '/api/admin/page-introductions/services',
      { badge: 'Unauthorized', title: 'Unauthorized', description: 'Unauthorized update' }
    );
    assert(unauthenticatedIntroductionUpdate.status === 401, 'Page introduction updates require admin authentication');
    const nowContent = await request('GET', '/api/settings/now');
    assert(
      nowContent.status === 200
        && typeof nowContent.body.data.now_learning === 'string'
        && typeof nowContent.body.data.now_building === 'string'
        && typeof nowContent.body.data.now_looking_for === 'string',
      'Public Now endpoint returns all editable update sections'
    );
    const unauthenticatedBannerSave = await request('PUT', '/api/admin/homepage/banner', {
      share_image_url: ''
    });
    assert(unauthenticatedBannerSave.status === 401, 'Only admins can publish or remove the homepage banner');
    const bannerAdminPage = await request('GET', '/admin/settings.html');
    assert(
      bannerAdminPage.status === 200
        && bannerAdminPage.body.includes('settings-cookie-gate-enabled')
        && bannerAdminPage.body.includes('settings-now-learning')
        && bannerAdminPage.body.includes('settings-now-building')
        && bannerAdminPage.body.includes('settings-now-looking-for')
        && bannerAdminPage.body.includes('settings-install-prompt-enabled')
        && !bannerAdminPage.body.includes('settings-share-image-file'),
      'Admin settings can edit Now page content'
    );
    const adminDashboardPage = await request('GET', '/admin/index.html');
    assert(
      adminDashboardPage.status === 200
        && adminDashboardPage.body.includes('href="/admin/homepage.html#sharing-banner-image"'),
      'Dashboard quick actions link directly to homepage banner management'
    );
    const adminLayoutScript = await request('GET', '/admin/js/admin-layout.js');
    const adminStyles = await request('GET', '/admin/css/admin.css');
    assert(
      adminLayoutScript.status === 200
        && adminLayoutScript.body.includes('admin-sidebar-footer')
        && adminStyles.status === 200
        && adminStyles.body.includes('.admin-sidebar-footer { flex: 0 0 auto; }'),
      'Admin sidebar footer remains clear of scrolling navigation'
    );
    const homepageAdminPage = await request('GET', '/admin/homepage.html');
    assert(
      homepageAdminPage.status === 200
        && homepageAdminPage.body.includes('id="sharing-banner-image"')
        && homepageAdminPage.body.includes('id="sharing-banner-upload-file"')
        && homepageAdminPage.body.includes('multiple'),
      'Homepage editor provides a dedicated visitor-facing banner uploader'
    );

    const homepage = await request('GET', '/api/settings/homepage');
    assert(
      homepage.status === 200
        && typeof homepage.body.data.about_title === 'string'
        && typeof homepage.body.data.about_description === 'string'
        && homepage.body.data.about_description.length > 0,
      'Homepage endpoint provides About page content, including its fallback when no CMS row exists'
    );
    assert(homepage.body.data.hero_title, 'Hero title is populated from database');
    assert(Object.prototype.hasOwnProperty.call(homepage.body.data, 'share_image_url'), 'Homepage CMS returns the configured display banner');

    // 3. Public Services
    console.log('\n--- 3. Public Services ---');
    const services = await request('GET', '/api/services');
    assert(services.status === 200, 'Services endpoint returns 200');
    assert(Array.isArray(services.body.data) && services.body.data.length > 0, 'Active services returned');
    assert(Array.isArray(services.body.data[0].features), 'Service features parsed properly');

    const projectsPage = await request('GET', '/projects.html');
    assert(projectsPage.status === 200, 'Projects page is served');
    assert(projectsPage.body.includes('projects-grid'), 'Projects page contains its public listing');
    assert(projectsPage.body.includes('application/ld+json'), 'Projects page includes server-rendered structured data');
    const projectAdminPage = await request('GET', '/admin/projects.html');
    assert(
      projectAdminPage.status === 200
        && projectAdminPage.body.includes('Choose from gallery')
        && projectAdminPage.body.includes('id="project-image-file" accept="image/*"'),
      'Project editor offers the device photo gallery picker'
    );
    const projectAdminScript = await request('GET', '/admin/js/projects.js');
    assert(
      projectAdminScript.status === 200
        && projectAdminScript.body.includes('uploadAdminFileInChunks(file'),
      'Selected project gallery images upload through the persistent image uploader'
    );
    const aboutPage = await request('GET', '/about.html');
    assert(aboutPage.status === 200, 'About page is served');
    assert(!aboutPage.body.includes('Loading the About story'), 'About page no longer shows the loading message');
    const homePage = await request('GET', '/');
    assert(homePage.body.includes('Tailwind CSS') && homePage.body.includes('MySQL'), 'Homepage marquee includes the requested technology skills');
    assert(
      homePage.body.includes('<title>Ghanashyam Budhathoki | Full-Stack Software Engineer</title>'),
      'Homepage title leads with the full personal name'
    );
    assert(
      homePage.body.includes('<h1 class="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-tight">\n              Ghanashyam Budhathoki'),
      'Homepage server-renders the full personal name as its primary heading'
    );
    assert(
      homePage.body.includes(`<link rel="canonical" href="${baseUrl}/">`)
        && homePage.body.includes('property="og:title"')
        && homePage.body.includes('name="twitter:card"'),
      'Homepage includes canonical and social search metadata'
    );
    const profileJsonLd = homePage.body.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    const profileStructuredData = profileJsonLd ? JSON.parse(profileJsonLd[1]) : [];
    assert(
      profileStructuredData.some(item => item['@type'] === 'Person' && item.name === 'Ghanashyam Budhathoki')
        && profileStructuredData.some(item =>
          item['@type'] === 'Person'
          && item.jobTitle === 'Senior Full-Stack Software Engineer'
          && item.knowsAbout.includes('Full-stack software engineering')
          && item.mainEntityOfPage['@id'] === `${baseUrl}/#webpage`
        )
        && profileStructuredData.some(item =>
          item['@type'] === 'ProfilePage'
          && item.mainEntity['@id'] === `${baseUrl}/#person`
        ),
      'Homepage connects the professional profile, expertise, and canonical profile page in structured data'
    );
    assert(
      homePage.body.includes('property="profile:first_name"')
        && homePage.body.includes('property="profile:last_name"')
        && homePage.body.includes('name="twitter:image:alt"'),
      'Homepage provides complete professional profile and accessible social-preview metadata'
    );
    const publicComponents = await request('GET', '/js/components.js');
    const publicHomepageLogic = await request('GET', '/js/home.js');
    assert(
      !publicComponents.body.includes('data-resume-link')
        && !publicComponents.body.includes('Download résumé')
        && !publicHomepageLogic.body.includes('resumeUrl')
        && !homePage.body.includes('hero-resume-cta'),
      'Résumé downloads are removed from public navigation and the homepage'
    );
    const testimonialsPage = await request('GET', '/testimonials.html');
    assert(testimonialsPage.status === 200, 'Testimonials page is served');
    assert(testimonialsPage.body.includes('testimonial-form'), 'Testimonials page contains its submission form');
    const albumPage = await request('GET', '/album.html');
    assert(albumPage.status === 200, 'Album page is served');
    assert(albumPage.body.includes('Some Photos &amp; Memories'), 'Album page contains the requested heading');
    const missingPage = await request('GET', '/this-page-does-not-exist');
    assert(missingPage.status === 404, 'Unknown page returns HTTP 404');
    assert(missingPage.body.includes('Page Not Found') && missingPage.body.includes('Back to Home'), 'Unknown page serves the branded not-found page');
    assert(missingPage.body.includes('/images/not-found-robot.png') && missingPage.body.includes('alt="A blue robot sits between the numbers 404."'), '404 page displays the robot illustration with descriptive alt text');
    const notFoundArt = await request('GET', '/images/not-found-robot.png');
    assert(notFoundArt.status === 200 && String(notFoundArt.headers['content-type']).includes('image/png'), '404 illustration is served as a PNG asset');

    const hiddenProjects = await request('GET', '/api/projects');
    assert(hiddenProjects.status === 200, 'Public projects endpoint returns 200');
    assert(Array.isArray(hiddenProjects.body.data), 'Public projects endpoint returns a list');
    const caseStudyProjects = ['recipe mix', 'growlly', 'fitsathi'].map(key =>
      hiddenProjects.body.data.find(project => project.title.toLowerCase().includes(key))
    );
    assert(
      caseStudyProjects.every(project => project && project.has_case_study && project.is_featured),
      'Recipe Mix, Growlly, and FitSathi are published with featured case studies'
    );
    assert(
      caseStudyProjects.every(project =>
        project.problem_statement && project.solution && project.impact && project.architecture
      ),
      'Each featured project has a complete problem, solution, impact, and architecture narrative'
    );
    assert(
      !caseStudyProjects[0].description.includes('filtering by available ingredients')
        && !caseStudyProjects[1].architecture.includes('does not document a technology stack'),
      'Case-study copy avoids overstating recipe filters or exposing missing-data notes'
    );
    const publicProjectsScript = await request('GET', '/js/projects.js');
    assert(
      publicProjectsScript.body.includes('<details class="project-case-study')
        && !publicProjectsScript.body.includes('<details open')
        && publicProjectsScript.body.includes('Case study'),
      'Project case studies are collapsed until opened by the visitor'
    );

    const publicAlbum = await request('GET', '/api/album');
    assert(publicAlbum.status === 200 && Array.isArray(publicAlbum.body.data), 'Public album endpoint returns a photo list');
    const unauthorizedAlbumAdmin = await request('GET', '/api/admin/album', null, { Authorization: '' });
    assert(unauthorizedAlbumAdmin.status === 401, 'Album management requires admin authentication');

    const publicTestimonial = await request('GET', '/api/testimonials');
    assert(publicTestimonial.status === 200 && publicTestimonial.body.data.length === 0, 'Unapproved testimonials are not public');
    const testimonialSubmission = await request('POST', '/api/testimonials', {
      author_name: 'Testimonial Reviewer',
      author_email: `testimonial-${Date.now()}@domain.com`,
      author_role: 'Project Partner',
      company: 'Test Company',
      content: 'This is a test testimonial that must wait for moderator approval.'
    });
    assert(testimonialSubmission.status === 201, 'Testimonial can be submitted for approval');
    submittedTestimonialId = testimonialSubmission.body.testimonial_id;
    assert(submittedTestimonialId, 'Testimonial submission returns its moderation ID');

    // 4. Public Articles
    console.log('\n--- 4. Public Articles Listing & Detail ---');
    const categories = await request('GET', '/api/blogs/categories');
    assert(categories.status === 200, 'Article categories endpoint returns 200');
    assert(
      categories.body.data.some(category => category.slug === 'general' && category.name === 'General'),
      'General category is available for the article filter'
    );

    const blogs = await request('GET', '/api/blogs');
    assert(blogs.status === 200, 'Blogs endpoint returns 200');
    assert(blogs.body.data.length > 0, 'Published blogs returned');
    const analyticsEvent = await request('POST', '/api/analytics/events', {
      event_type: 'project_open',
      page_path: '/projects.html'
    });
    const rejectedAnalyticsEvent = await request('POST', '/api/analytics/events', {
      event_type: 'project_open',
      page_path: '/private'
    });
    assert(analyticsEvent.status === 202, 'Portfolio engagement event is recorded');
    assert(rejectedAnalyticsEvent.status === 400, 'Unknown analytics event paths are rejected');
    const testVisitorId = crypto.randomBytes(32).toString('hex');
    const testVisitorKey = crypto.createHash('sha256').update(testVisitorId).digest('hex');
    testVisitorKeys.push(testVisitorKey);
    const recordedVisit = await request('POST', '/api/analytics/visits', {
      visitor_id: testVisitorId
    }, { 'x-vercel-ip-country': 'NP' });
    assert(
      recordedVisit.status === 202 && recordedVisit.body.data.visitor_id === testVisitorId,
      'Visitor analytics accepts a visit and returns its anonymous browser identifier'
    );
    const savedVisit = await db.query(
      'SELECT visitor_key, country_code FROM portfolio_visits WHERE visitor_key = $1',
      [testVisitorKey]
    );
    assert(
      savedVisit.rows.length === 1
        && savedVisit.rows[0].visitor_key === testVisitorKey
        && savedVisit.rows[0].country_code.trim() === 'NP',
      'Visitor analytics stores only a hashed identifier and normalized country code'
    );
    const undetectedVisitorId = crypto.randomBytes(32).toString('hex');
    const undetectedVisitorKey = crypto.createHash('sha256').update(undetectedVisitorId).digest('hex');
    testVisitorKeys.push(undetectedVisitorKey);
    await request('POST', '/api/analytics/visits', { visitor_id: undetectedVisitorId });
    const undetectedVisit = await db.query(
      'SELECT country_code FROM portfolio_visits WHERE visitor_key = $1',
      [undetectedVisitorKey]
    );
    assert(
      undetectedVisit.rows.length === 1 && undetectedVisit.rows[0].country_code === null,
      'Visitor analytics records visits as undetected when no trusted country is available'
    );
    const rejectedVisitorId = await request('POST', '/api/analytics/visits', {
      visitor_id: 'not-a-valid-visitor-id'
    });
    assert(rejectedVisitorId.status === 400, 'Malformed visitor identifiers are rejected');
    testBlogId = blogs.body.data[0].id;
    testBlogSlug = blogs.body.data[0].slug;
    const initialViews = blogs.body.data[0].view_count;

    const blogDetail = await request('GET', `/api/blogs/slug/${testBlogSlug}`);
    assert(blogDetail.status === 200, 'Blog detail returns 200');
    assert(blogDetail.body.data.slug === testBlogSlug, 'Blog slug matches');
    assert(Array.isArray(blogDetail.body.data.tags), 'Blog tags returned');

    const articlesPage = await request('GET', '/articles');
    assert(articlesPage.status === 200, 'Article listing route returns 200');
    assert(articlesPage.body.includes('Articles & Insights'), 'Article listing page is served at /articles');

    const articlePage = await request('GET', `/articles/${testBlogSlug}`);
    assert(articlePage.status === 200, 'Article slug route returns 200');
    assert(articlePage.body.includes(`/articles/${testBlogSlug}`), 'Article metadata uses the canonical slug URL');
    assert(articlePage.body.includes('content="Ghanashyam Budhathoki"'), 'Article metadata names Ghanashyam Budhathoki');
    assert(!articlePage.body.includes('Loading Article...'), 'Article title is rendered before client-side loading');
    if (blogDetail.body.data.featured_image) {
      assert(articlePage.body.includes(`src="${blogDetail.body.data.featured_image}"`), 'Uploaded article cover is rendered by the server');
    }
    assert(!articlePage.body.includes('images.unsplash.com/photo-1558494949-ef010cbdcc31'), 'Generic stock cover is not rendered');

    const legacyArticleRoute = await request('GET', `/blog/${testBlogSlug}`);
    assert(legacyArticleRoute.status === 301, 'Legacy blog slug route redirects permanently');
    assert(legacyArticleRoute.headers.location === `/articles/${testBlogSlug}`, 'Legacy blog slug redirects to its article URL');

    const legacyListingRoute = await request('GET', '/blog.html');
    assert(legacyListingRoute.status === 301, 'Legacy blog listing route redirects permanently');
    assert(legacyListingRoute.headers.location === '/articles', 'Legacy listing redirects to /articles');

    const legacyDetailRoute = await request('GET', `/blog-detail.html?slug=${encodeURIComponent(testBlogSlug)}`);
    assert(legacyDetailRoute.status === 301, 'Legacy article detail route redirects permanently');
    assert(legacyDetailRoute.headers.location === `/articles/${testBlogSlug}`, 'Legacy detail redirects to the matching article URL');

    // 5. Genuine View Counter & Duplicate Protection
    console.log('\n--- 5. Dynamic Blog View Counter & Duplicate-Protection ---');
    const testUserAgent = `TestViewerAgent-${Date.now()}`;
    const viewHeaders = { 'User-Agent': testUserAgent };

    // First view with new client
    const view1 = await request('POST', `/api/blogs/${testBlogId}/view`, null, viewHeaders);
    assert(view1.status === 200, 'View counter endpoint returns 200');
    assert(view1.body.counted === true, 'First view is counted');
    const countedViews = view1.body.view_count;

    // Immediate second view from same client
    const view2 = await request('POST', `/api/blogs/${testBlogId}/view`, null, viewHeaders);
    assert(view2.status === 200, 'Duplicate view attempt returns 200');
    assert(view2.body.counted === false, 'Duplicate view is rejected by anti-cheat cool-down');
    assert(view2.body.view_count === countedViews, 'View count remains unchanged on duplicate attempt');

    // 6. Comments & Moderation
    console.log('\n--- 6. Public Comment Submission & Moderation ---');
    const initialComments = await request('GET', `/api/blogs/${testBlogId}/comments`);
    const initialCommentCount = initialComments.body.data.length;

    // Submit new comment
    const newComment = await request('POST', `/api/blogs/${testBlogId}/comments`, {
      author_name: 'Test Reviewer',
      author_email: 'reviewer@domain.com',
      comment_text: 'This is an automated test comment awaiting approval.'
    });
    assert(newComment.status === 201, 'Comment submitted with 201 Created');
    submittedCommentId = newComment.body.comment_id;
    const unauthenticatedCommentReply = await request('PUT', `/api/admin/comments/${submittedCommentId}/reply`, {
      reply: 'This reply must be rejected.'
    });
    assert(unauthenticatedCommentReply.status === 401, 'Only admins can reply to article comments');

    // Verify comment is NOT visible on public endpoint (pending status)
    const commentsAfterSubmit = await request('GET', `/api/blogs/${testBlogId}/comments`);
    assert(commentsAfterSubmit.body.data.length === initialCommentCount, 'Pending comment is hidden from public display');

    // 7. Contact Form Submission
    console.log('\n--- 7. Public Contact Form ---');
    const contactRes = await request('POST', '/api/contact', {
      name: 'Alice Developer',
      email: 'alice@example.com',
      phone: '+1 555-9080',
      subject: 'Integration Test Inquiry',
      message: 'Testing public contact form endpoint.',
      preferred_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      preferred_time: '14:30',
      preferred_timezone: 'Asia/Kathmandu'
    });
    assert(contactRes.status === 201, 'Contact message submitted with 201 Created');
    submittedContactId = contactRes.body.id;
    const contactWithoutDate = await request('POST', '/api/contact', {
      name: 'Alice Developer',
      email: 'alice@example.com',
      subject: 'Invalid date request',
      message: 'A time should require a date.',
      preferred_time: '14:30'
    });
    assert(contactWithoutDate.status === 400, 'Preferred time requires a preferred date');

    // 8. Admin Authentication & Protection
    console.log('\n--- 8. Admin Authentication & Route Protection ---');
    const unauthStats = await request('GET', '/api/admin/dashboard');
    assert(unauthStats.status === 401, 'Unauthorized request to /api/admin/dashboard blocked with 401');
    const unauthVisitorAnalytics = await request('GET', '/api/admin/analytics/visitors?period=today');
    assert(unauthVisitorAnalytics.status === 401, 'Visitor analytics requires administrator authentication');

    // Login with seeded admin
    const loginRes = await request('POST', '/api/auth/login', {
      email: 'admin@portfolio.com',
      password: 'Admin@123456'
    });
    assert(loginRes.status === 200, 'Admin login succeeded with 200');
    assert(loginRes.body.token, 'JWT token returned');
    adminToken = loginRes.body.token;
    const originalIntroductionResponse = await request('GET', '/api/admin/page-introductions');
    const originalServicesIntroduction = originalIntroductionResponse.body.data
      .find(page => page.page_key === 'services');
    const updateIntroduction = await request('PUT', '/api/admin/page-introductions/services', {
      badge: 'Test badge',
      title: 'Test services heading',
      description: 'Test services description.'
    });
    const publishedIntroduction = await request('GET', '/api/settings/page-introductions');
    const invalidIntroduction = await request('PUT', '/api/admin/page-introductions/services', {
      badge: '',
      title: '',
      description: ''
    });
    const restoreIntroduction = await request(
      'PUT',
      '/api/admin/page-introductions/services',
      originalServicesIntroduction
    );
    assert(
      originalIntroductionResponse.status === 200
        && updateIntroduction.status === 200
        && publishedIntroduction.body.data.find(page => page.page_key === 'services')?.title === 'Test services heading'
        && invalidIntroduction.status === 400
        && restoreIntroduction.status === 200,
      'Page introduction edits are validated, published through the public API, and restorable'
    );
    const unauthenticatedPin = await request(
      'PATCH',
      `/api/admin/blogs/${testBlogId}/pin`,
      { is_pinned: true },
      { Authorization: 'Bearer invalid' }
    );
    assert(unauthenticatedPin.status === 401, 'Pinning articles requires administrator authentication');

    const pinTargets = blogs.body.data.slice(0, 2);
    const originalPinStates = pinTargets.map(blog => Boolean(blog.is_pinned));
    const pinResults = [];
    for (const blog of pinTargets) {
      pinResults.push(await request('PATCH', `/api/admin/blogs/${blog.id}/pin`, { is_pinned: true }));
    }
    const invalidPin = await request('PATCH', `/api/admin/blogs/${pinTargets[0].id}/pin`, { is_pinned: 'true' });
    const pinnedBlogs = await request('GET', '/api/blogs?limit=50');
    for (let index = 0; index < pinTargets.length; index += 1) {
      await request('PATCH', `/api/admin/blogs/${pinTargets[index].id}/pin`, {
        is_pinned: originalPinStates[index]
      });
    }
    const firstUnpinnedIndex = pinnedBlogs.body.data.findIndex(blog => !blog.is_pinned);
    const pinnedBoundary = firstUnpinnedIndex === -1 ? pinnedBlogs.body.data.length : firstUnpinnedIndex;
    assert(
      pinResults.every(result => result.status === 200)
        && pinTargets.every(blog => pinnedBlogs.body.data.findIndex(item => item.id === blog.id) < pinnedBoundary),
      'Multiple pinned articles appear before unpinned articles in the public feed'
    );
    assert(invalidPin.status === 400, 'Pin status rejects non-boolean values');

    const adminDashboard = await request('GET', '/api/admin/dashboard');
    assert(Number.isFinite(adminDashboard.body.stats.total_projects), 'Admin dashboard project metrics come from the database');
    const visitorPeriods = ['today', '7d', '30d', '90d', 'year', 'all'];
    for (const period of visitorPeriods) {
      const visitorSummary = await request('GET', `/api/admin/analytics/visitors?period=${period}`);
      assert(
        visitorSummary.status === 200
          && visitorSummary.body.success
          && Array.isArray(visitorSummary.body.data.countries),
        `Visitor analytics returns database data for the ${period} filter`
      );
    }
    const visitorSummary = await request('GET', '/api/admin/analytics/visitors?period=all');
    assert(
      visitorSummary.body.data.countries.some(country => country.country_code === 'NP' && country.visitors > 0),
      'Admin visitor summary aggregates newly recorded country visits'
    );
    const todayVisitorSummary = await request('GET', '/api/admin/analytics/visitors?period=today');
    assert(
      todayVisitorSummary.body.data.countries.some(country => country.country_code === 'NP' && country.visitors > 0),
      'Date-filtered visitor analytics includes visits recorded today'
    );
    const invalidVisitorPeriod = await request('GET', '/api/admin/analytics/visitors?period=forever');
    assert(invalidVisitorPeriod.status === 400, 'Unsupported visitor analytics periods are rejected');

    const exportUserEmail = `cms-export-${Date.now()}@example.com`;
    const exportUserRegistration = await request('POST', '/api/user/auth/register', {
      name: 'CMS Export Test User',
      email: exportUserEmail,
      password: 'TestPassword!234'
    });
    assert(exportUserRegistration.status === 201, 'A real user account is available for export filter tests');
    const standardUserToken = exportUserRegistration.body.token;
    const userHeaders = { Authorization: `Bearer ${standardUserToken}` };
    const initialAssistantPreferences = await request('GET', '/api/user/assistant/preferences', null, userHeaders);
    assert(
      initialAssistantPreferences.status === 200
        && initialAssistantPreferences.body.data.response_language === 'auto'
        && initialAssistantPreferences.body.data.assistant_mode === 'portfolio',
      'New accounts receive default assistant preferences'
    );
    const savedAssistantPreferences = await request('PUT', '/api/user/assistant/preferences', {
      response_language: 'ne',
      assistant_mode: 'study',
      web_search_enabled: false
    }, userHeaders);
    const loadedAssistantPreferences = await request('GET', '/api/user/assistant/preferences', null, userHeaders);
    assert(
      savedAssistantPreferences.status === 200
        && loadedAssistantPreferences.body.data.response_language === 'ne'
        && loadedAssistantPreferences.body.data.assistant_mode === 'study'
        && !Boolean(loadedAssistantPreferences.body.data.web_search_enabled),
      'Assistant language, mode, and search preference persist per account'
    );
    const userConversation = await request('POST', '/api/user/conversations', { title: 'Important notes' }, userHeaders);
    const pinnedConversation = await request('PATCH', `/api/user/conversations/${userConversation.body.conversation.id}`, {
      is_pinned: true
    }, userHeaders);
    const pinnedConversationList = await request('GET', '/api/user/conversations', null, userHeaders);
    assert(
      pinnedConversation.status === 200
        && pinnedConversationList.body.conversations.some(item => item.id === userConversation.body.conversation.id && Boolean(item.is_pinned)),
      'Users can pin important conversations and find them in conversation history'
    );
    const unpinnedConversation = await request('PATCH', `/api/user/conversations/${userConversation.body.conversation.id}`, {
      is_pinned: false
    }, userHeaders);
    assert(unpinnedConversation.status === 200, 'Users can unpin conversations');

    const documentBoundary = `assistant-doc-${Date.now()}`;
    const docxData = zipSync({
      'word/document.xml': strToU8('<w:document><w:body><w:p><w:r><w:t>Quarterly plan for product launch</w:t></w:r></w:p></w:body></w:document>')
    });
    const uploadedDocument = await request(
      'POST',
      '/api/user/assistant/documents',
      multipartFile('file', 'plan.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', docxData, documentBoundary),
      { ...userHeaders, 'Content-Type': `multipart/form-data; boundary=${documentBoundary}` }
    );
    assert(
      uploadedDocument.status === 201
        && uploadedDocument.body.characterCount > 10
        && uploadedDocument.body.document.file_name === 'plan.docx',
      'A private DOCX can be extracted and added to Personal Knowledge'
    );
    const personalDocuments = await request('GET', '/api/user/assistant/documents', null, userHeaders);
    assert(
      personalDocuments.status === 200
        && personalDocuments.body.documents.some(document => document.id === uploadedDocument.body.document.id),
      'Users can list their own Personal Knowledge documents'
    );
    const spreadsheetBoundary = `assistant-sheet-${Date.now()}`;
    const xlsxData = zipSync({
      'xl/worksheets/sheet1.xml': strToU8('<worksheet><sheetData><row><c r="A1" t="inlineStr"><is><t>Quarterly revenue forecast</t></is></c></row></sheetData></worksheet>')
    });
    const uploadedSpreadsheet = await request(
      'POST',
      '/api/user/assistant/documents',
      multipartFile('file', 'forecast.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', xlsxData, spreadsheetBoundary),
      { ...userHeaders, 'Content-Type': `multipart/form-data; boundary=${spreadsheetBoundary}` }
    );
    assert(
      uploadedSpreadsheet.status === 201 && uploadedSpreadsheet.body.characterCount > 10,
      'An XLSX spreadsheet can be extracted and added to Personal Knowledge'
    );
    const pdfBoundary = `assistant-pdf-${Date.now()}`;
    const pdfData = fs.readFileSync(path.join(path.dirname(require.resolve('pdf-parse')), 'test', 'data', '04-valid.pdf'));
    const uploadedPdf = await request(
      'POST',
      '/api/user/assistant/documents',
      multipartFile('file', 'launch-plan.pdf', 'application/pdf', pdfData, pdfBoundary),
      { ...userHeaders, 'Content-Type': `multipart/form-data; boundary=${pdfBoundary}` }
    );
    assert(
      uploadedPdf.status === 201 && uploadedPdf.body.characterCount > 10,
      'A PDF can be extracted and added to Personal Knowledge'
    );

    const tinyPng = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lU8AAAAASUVORK5CYII=', 'base64');
    const imageBoundary = `assistant-image-${Date.now()}`;
    const uploadedImage = await request(
      'POST',
      '/api/user/assistant/images',
      multipartFile('file', 'question.png', 'image/png', tinyPng, imageBoundary),
      { ...userHeaders, 'Content-Type': `multipart/form-data; boundary=${imageBoundary}` }
    );
    const privateImageResponse = uploadedImage.body.imageId
      ? await requestBuffer('GET', `/api/upload/${uploadedImage.body.imageId}`)
      : { status: 0 };
    assert(
      uploadedImage.status === 201 && privateImageResponse.status === 404,
      'Image-understanding uploads are private and are not exposed by the public asset URL'
    );
    const previousAiKey = process.env.OPENROUTER_API_KEY;
    const previousAssistantFetch = global.fetch;
    const assistantRequests = [];
    process.env.OPENROUTER_API_KEY = 'test-private-assistant-key';
    global.fetch = async (url, options) => {
      const requestBody = JSON.parse(options.body);
      assistantRequests.push({ url: String(url), body: requestBody });
      if (String(url).endsWith('/embeddings')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ data: requestBody.input.map(() => ({ embedding: Array(1536).fill(0) })) })
        };
      }
      return {
        ok: true,
        status: 200,
        body: (async function* () {
          yield Buffer.from('data: {"choices":[{"delta":{"content":"The image shows a test scene."}}]}\n\n');
          yield Buffer.from('data: [DONE]\n\n');
        })()
      };
    };
    let privateAssistantReply;
    try {
      privateAssistantReply = await request(
        'POST',
        `/api/user/conversations/${userConversation.body.conversation.id}/messages/stream`,
        {
          message: 'What is shown, and what does my launch plan say?',
          language: 'ne',
          mode: 'study',
          web_search_enabled: false,
          documentId: uploadedDocument.body.document.id,
          imageId: uploadedImage.body.imageId
        },
        userHeaders
      );
    } finally {
      global.fetch = previousAssistantFetch;
      if (previousAiKey === undefined) delete process.env.OPENROUTER_API_KEY;
      else process.env.OPENROUTER_API_KEY = previousAiKey;
    }
    const assistantCompletion = assistantRequests.find(item => item.url.endsWith('/chat/completions'));
    const assistantSystemPrompt = assistantCompletion?.body.messages[0]?.content || '';
    const assistantUserMessage = assistantCompletion?.body.messages.at(-1)?.content;
    assert(
      privateAssistantReply.status === 200
        && privateAssistantReply.body.includes('The image shows a test scene.')
        && assistantSystemPrompt.includes('Quarterly plan for product launch')
        && assistantSystemPrompt.includes('patient study tutor')
        && !assistantCompletion?.body.plugins,
      'Chat uses the attached private document and saved study/search preferences'
    );
    assert(
      Array.isArray(assistantUserMessage)
        && assistantUserMessage[1]?.image_url?.url.startsWith('data:image/png;base64,'),
      'Chat sends uploaded images to the vision model as private multimodal input'
    );
    const deletePrivateImage = await request('DELETE', `/api/user/assistant/images/${uploadedImage.body.imageId}`, null, userHeaders);
    const deletedPrivateImageResponse = await requestBuffer('GET', `/api/upload/${uploadedImage.body.imageId}`);
    assert(
      deletePrivateImage.status === 200 && deletedPrivateImageResponse.status === 404,
      'Users can permanently remove their private image-understanding uploads'
    );

    const protectedMessagesPage = await request('GET', '/admin/messages.html', null, { Authorization: 'Bearer' });
    const nonAdminMessagesPage = await request('GET', '/admin/messages.html', null, {
      Authorization: `Bearer ${standardUserToken}`
    });
    const nonAdminCommentsPage = await request('GET', '/admin/comments.html', null, {
      Authorization: `Bearer ${standardUserToken}`
    });
    assert(protectedMessagesPage.status === 302, 'Unauthenticated visitors are redirected away from private message controls');
    assert(
      nonAdminMessagesPage.status === 403 && nonAdminCommentsPage.status === 403,
      'Normal user accounts cannot open the admin reply interfaces'
    );
    const nonAdminMessageList = await request('GET', '/api/admin/messages', null, {
      Authorization: `Bearer ${standardUserToken}`
    });
    assert([401, 403].includes(nonAdminMessageList.status), 'Normal user accounts cannot access private contact messages');
    const nonAdminReplyHistory = await request('GET', `/api/admin/messages/${submittedContactId}`, null, {
      Authorization: `Bearer ${standardUserToken}`
    });
    assert([401, 403].includes(nonAdminReplyHistory.status), 'Normal user accounts cannot access private message and reply history');
    const nonAdminReplyCreate = await request('POST', `/api/admin/messages/${submittedContactId}/replies`, {
      reply: 'This must remain inaccessible to a normal user.'
    }, { Authorization: `Bearer ${standardUserToken}` });
    assert([401, 403].includes(nonAdminReplyCreate.status), 'Normal user accounts cannot create private admin replies');

    const csvExport = await request('GET', '/api/admin/users/export?format=csv');
    assert(
      csvExport.status === 200
        && csvExport.headers['content-type'].includes('text/csv')
        && csvExport.body.includes('"Name","Email","Registration Date","Account Status","Last Activity","AI Message Count"'),
      'Admin user export returns a CSV with only approved account fields'
    );
    const unauthenticatedExport = await request('GET', '/api/admin/users/export?format=xlsx', null, { Authorization: 'Bearer invalid-token' });
    assert(unauthenticatedExport.status === 401, 'User exports require admin authentication');
    const filteredCsvExport = await request('GET', `/api/admin/users/export?format=csv&status=active&q=${encodeURIComponent(exportUserEmail)}`);
    const filteredUserList = await request('GET', `/api/admin/users?status=active&q=${encodeURIComponent(exportUserEmail)}`);
    assert(
      filteredUserList.status === 200 && filteredUserList.body.users.some(user => user.email === exportUserEmail),
      'User search filters match on both account name and email'
    );
    assert(
      filteredCsvExport.status === 200 && filteredCsvExport.body.includes(exportUserEmail)
        && !filteredCsvExport.body.includes('TestPassword!234'),
      'CSV export respects active-user search filters without exposing credentials'
    );
    const xlsxExport = await requestBuffer(
      'GET',
      `/api/admin/users/export?format=xlsx&status=active&q=${encodeURIComponent(exportUserEmail)}`
    );
    const xlsxFiles = unzipSync(xlsxExport.body);
    const exportedSheet = strFromU8(xlsxFiles['xl/worksheets/sheet1.xml']);
    assert(xlsxExport.status === 200 && xlsxFiles['xl/workbook.xml'] && exportedSheet, 'Admin user export is a valid XLSX workbook archive');
    assert(
      ['Name', 'Email', 'Registration Date', 'Account Status', 'Last Activity', 'AI Message Count']
        .every(header => exportedSheet.includes(`>${header}</t>`))
        && exportedSheet.includes(exportUserEmail)
        && !exportedSheet.includes('password_hash')
        && !exportedSheet.includes('session_token'),
      'XLSX export contains the approved account columns, excludes credentials, and honors status filters'
    );
    const disableExportUser = await request('PATCH', `/api/admin/users/${exportUserRegistration.body.user.id}/status`, { status: 'disabled' });
    const activeOnlyExport = await request('GET', `/api/admin/users/export?format=csv&status=active&q=${encodeURIComponent(exportUserEmail)}`);
    const disabledOnlyExport = await request('GET', `/api/admin/users/export?format=csv&status=disabled&q=${encodeURIComponent(exportUserEmail)}`);
    assert(
      disableExportUser.status === 200
        && !activeOnlyExport.body.includes(exportUserEmail)
        && disabledOnlyExport.body.includes(exportUserEmail),
      'Filtered exports reflect account status changes'
    );
    await request('DELETE', `/api/admin/users/${exportUserRegistration.body.user.id}`);

    const aiAdminPage = await request('GET', '/admin/ai.html');
    assert(aiAdminPage.status === 200 && aiAdminPage.body.includes('AI Knowledge & Behavior'), 'AI knowledge and behavior control center is served');
    const aiAdminData = await request('GET', '/api/admin/ai');
    assert(aiAdminData.status === 200 && aiAdminData.body.success, 'Admin can load AI knowledge and behavior settings');
    const originalAiConfiguration = aiAdminData.body.data.configuration;
    const disableAiWebSearch = await request('PUT', '/api/admin/ai/configuration', {
      model: originalAiConfiguration.model,
      web_search_enabled: false
    });
    const disabledAiConfiguration = await request('GET', '/api/admin/ai');
    assert(disableAiWebSearch.status === 200 && !Boolean(disabledAiConfiguration.body.data.configuration.web_search_enabled), 'Admin can disable and persist external web search');
    const restoreAiConfiguration = await request('PUT', '/api/admin/ai/configuration', {
      model: originalAiConfiguration.model,
      web_search_enabled: Boolean(originalAiConfiguration.web_search_enabled)
    });
    assert(restoreAiConfiguration.status === 200, 'Original AI response settings are restored after configuration checks');
    const savedKnowledge = await request('POST', '/api/admin/ai/documents', {
      title: 'Integration test AI knowledge',
      category: 'testing',
      source_type: 'custom',
      content: 'The integration test verifies retrieved AI knowledge persistence.',
      is_active: true
    });
    assert(savedKnowledge.status === 201 && savedKnowledge.body.data.chunks === 1, 'Admin can create and index an AI knowledge document');
    const loadedKnowledge = await request('GET', `/api/admin/ai/documents/${savedKnowledge.body.data.id}`);
    assert(loadedKnowledge.status === 200 && loadedKnowledge.body.data.content.includes('retrieved AI knowledge'), 'Admin can load a knowledge document for editing');
    const editedKnowledge = await request('PUT', `/api/admin/ai/documents/${savedKnowledge.body.data.id}`, {
      title: 'Integration test AI knowledge',
      category: 'testing',
      source_type: 'custom',
      content: 'The integration test verifies retrieved AI knowledge persistence and document editing.',
      is_active: true
    });
    assert(editedKnowledge.status === 200, 'Admin can edit and re-index an AI knowledge document');
    const disabledKnowledge = await request('PATCH', `/api/admin/ai/documents/${savedKnowledge.body.data.id}/status`, { is_active: false });
    assert(disabledKnowledge.status === 200, 'Admin can temporarily disable an AI knowledge document');
    const enabledKnowledge = await request('PATCH', `/api/admin/ai/documents/${savedKnowledge.body.data.id}/status`, { is_active: true });
    assert(enabledKnowledge.status === 200, 'Admin can re-enable an AI knowledge document');
    const savedInstruction = await request('POST', '/api/admin/ai/instructions', {
      title: 'Integration test response rule',
      topic: 'testing',
      condition_text: 'When an integration test is running.',
      instruction: 'Keep test responses concise.',
      priority: 10,
      is_active: true
    });
    assert(savedInstruction.status === 201, 'Admin can create an AI behavior instruction');
    const editedInstruction = await request('PUT', `/api/admin/ai/instructions/${savedInstruction.body.data.id}`, {
      title: 'Integration test response rule',
      topic: 'testing',
      condition_text: 'When an integration test is running.',
      instruction: 'Keep test responses brief and factual.',
      priority: 10,
      is_active: true
    });
    assert(editedInstruction.status === 200, 'Admin can edit an AI behavior instruction');
    const instructionHistory = await request('GET', `/api/admin/ai/instructions/${savedInstruction.body.data.id}/history`);
    assert(instructionHistory.status === 200 && instructionHistory.body.data.length > 0, 'AI instruction edits are versioned');
    const disabledInstruction = await request('PATCH', `/api/admin/ai/instructions/${savedInstruction.body.data.id}/status`, { is_active: false });
    assert(disabledInstruction.status === 200, 'Admin can temporarily disable an AI behavior instruction');
    const removedInstruction = await request('DELETE', `/api/admin/ai/instructions/${savedInstruction.body.data.id}`);
    assert(removedInstruction.status === 200, 'Admin can delete an AI behavior instruction');
    const removedKnowledge = await request('DELETE', `/api/admin/ai/documents/${savedKnowledge.body.data.id}`);
    assert(removedKnowledge.status === 200, 'Admin can delete an AI knowledge document');

    const adminMessages = await request('GET', '/api/admin/messages');
    const adminMessagesPage = await request('GET', '/admin/messages.html');
    assert(
      adminMessagesPage.status === 200
        && adminMessagesPage.body.includes('message-reply-form')
        && adminMessagesPage.body.includes('not emailed or shown on the public website'),
      'Authorized admins can open the private message reply interface'
    );
    const submittedInquiry = adminMessages.body.data.find(message => String(message.id) === String(submittedContactId));
    assert(submittedInquiry?.preferred_date, 'Admin inbox includes the preferred meeting date');
    assert(submittedInquiry?.preferred_time === '14:30' && submittedInquiry?.preferred_timezone === 'Asia/Kathmandu', 'Admin inbox includes requested time and visitor time zone');
    const inquiryDetail = await request('GET', `/api/admin/messages/${submittedContactId}`);
    assert(inquiryDetail.body.data.preferred_date && inquiryDetail.body.data.preferred_time === '14:30', 'Admin inquiry detail includes the preferred date and time');
    assert(Array.isArray(inquiryDetail.body.data.replies), 'Admin message detail includes a private reply history');
    assert(
      inquiryDetail.body.data.replies.length === 0
        && !Object.prototype.hasOwnProperty.call(submittedInquiry, 'replies'),
      'Private reply history is available only from the authenticated message detail endpoint'
    );
    const emptyPrivateReply = await request('POST', `/api/admin/messages/${submittedContactId}/replies`, { reply: '  ' });
    assert(emptyPrivateReply.status === 400, 'Private replies cannot be empty');
    const oversizedPrivateReply = await request('POST', `/api/admin/messages/${submittedContactId}/replies`, {
      reply: 'x'.repeat(10001)
    });
    assert(oversizedPrivateReply.status === 400, 'Private replies enforce the 10000-character limit');
    const savedPrivateReply = await request('POST', `/api/admin/messages/${submittedContactId}/replies`, {
      reply: 'Thank you for your inquiry. I will follow up with you shortly.'
    });
    assert(
      savedPrivateReply.status === 201,
      `Admin can save a private reply to a contact message (${savedPrivateReply.status}: ${JSON.stringify(savedPrivateReply.body)})`
    );
    const privateReplyId = savedPrivateReply.body.data.id;
    const nonAdminReplyEdit = await request('PUT', `/api/admin/messages/${submittedContactId}/replies/${privateReplyId}`, {
      reply: 'A normal user must not edit this.'
    }, { Authorization: `Bearer ${standardUserToken}` });
    const nonAdminReplyDelete = await request('DELETE', `/api/admin/messages/${submittedContactId}/replies/${privateReplyId}`, null, {
      Authorization: `Bearer ${standardUserToken}`
    });
    assert(
      [401, 403].includes(nonAdminReplyEdit.status) && [401, 403].includes(nonAdminReplyDelete.status),
      'Normal user accounts cannot edit or delete private admin replies'
    );
    const updatedPrivateReply = await request('PUT', `/api/admin/messages/${submittedContactId}/replies/${privateReplyId}`, {
      reply: 'Thank you for your inquiry. I will follow up with you soon.'
    });
    assert(
      updatedPrivateReply.status === 200
        && updatedPrivateReply.body.data.reply_text.endsWith('soon.'),
      'Admin can edit a private reply'
    );
    const updatedInquiryDetail = await request('GET', `/api/admin/messages/${submittedContactId}`);
    assert(
      updatedInquiryDetail.status === 200
        && updatedInquiryDetail.body.data.replies.length === 1
        && updatedInquiryDetail.body.data.replies[0].reply_text.endsWith('soon.'),
      'Edited private reply is persisted in chronological message history'
    );
    const secondPrivateReply = await request('POST', `/api/admin/messages/${submittedContactId}/replies`, {
      reply: 'A second private follow-up.'
    });
    const fullPrivateHistory = await request('GET', `/api/admin/messages/${submittedContactId}`);
    assert(
      secondPrivateReply.status === 201
        && fullPrivateHistory.body.data.replies.length === 2
        && String(fullPrivateHistory.body.data.replies[0].id) === String(privateReplyId)
        && String(fullPrivateHistory.body.data.replies[1].id) === String(secondPrivateReply.body.data.id),
      'Admin reply history preserves chronological message order'
    );
    const repliedMessageList = await request('GET', '/api/admin/messages');
    assert(
      Number(repliedMessageList.body.data.find(message => String(message.id) === String(submittedContactId))?.reply_count) === 2,
      'Admin inbox shows reply status for messages with private replies'
    );
    await request('DELETE', `/api/admin/messages/${submittedContactId}/replies/${secondPrivateReply.body.data.id}`);
    const removedPrivateReply = await request('DELETE', `/api/admin/messages/${submittedContactId}/replies/${privateReplyId}`);
    const detailAfterReplyRemoval = await request('GET', `/api/admin/messages/${submittedContactId}`);
    assert(
      removedPrivateReply.status === 200 && detailAfterReplyRemoval.body.data.replies.length === 0,
      'Admin can delete a private reply from its history'
    );

    const originalSettings = settings.body.data;
    const originalHomepageContent = homepage.body.data;
    const homepageStatsUpdate = await request('PUT', '/api/admin/homepage', {
      ...originalHomepageContent,
      about_experience_years: '2.5+',
      contact_cta_btn_url: '/services.html'
    });
    const publicHomepageStats = await request('GET', '/api/settings/homepage');
    const invalidContactCta = await request('PUT', '/api/admin/homepage', {
      ...originalHomepageContent,
      contact_cta_btn_url: 'javascript:alert(1)'
    });
    const restoreHomepageStats = await request('PUT', '/api/admin/homepage', originalHomepageContent);
    assert(homepageStatsUpdate.status === 200, 'Admin can save CMS-managed homepage statistics');
    assert(publicHomepageStats.body.data.about_experience_years === '2.5+', 'Public homepage API immediately exposes the saved statistic');
    assert(publicHomepageStats.body.data.contact_cta_btn_url === '/services.html', 'Homepage CTA destination is editable and public');
    assert(invalidContactCta.status === 400, 'Homepage CTA rejects unknown or unsafe destinations');
    assert(restoreHomepageStats.status === 200, 'Original homepage statistics are restored after CMS checks');

    const availabilityUpdate = await request('PUT', '/api/admin/settings', {
      ...originalSettings,
      contact_phone: '+9779865438982',
      address: 'Dolakha,Nepal',
      project_availability: false,
      booking_url: 'https://cal.example.com/discovery',
      header_cta_text: 'Explore AI',
      header_cta_url: '/chat',
      cookie_gate_enabled: false,
      cookie_gate_title: 'Please verify first',
      cookie_gate_message: 'Complete the robot check and accept cookies.',
      install_prompt_enabled: true,
      install_prompt_title: 'Install my portfolio',
      install_prompt_message: 'Keep the portfolio one tap away.',
      install_prompt_button_text: 'Add to device',
      navigation_links: [
        { label: 'Start', href: '/index.html', visible: true, order: 0 },
        { label: 'About', href: '/about.html', visible: true, order: 1 }
      ],
      footer_links: [
        { label: 'Now', href: '/now', visible: true, order: 0 }
      ],
      now_learning: 'Learning database design.',
      now_building: 'Building a portfolio Now page.',
      now_looking_for: 'Open to thoughtful collaborations.'
    });
    const updatedAvailability = await request('GET', '/api/settings');
    const updatedNowContent = await request('GET', '/api/settings/now');
    const invalidNavigation = await request('PUT', '/api/admin/settings', {
      ...originalSettings,
      navigation_links: [{ label: 'Unsafe', href: 'javascript:alert(1)', visible: true, order: 0 }]
    });
    const invalidHeaderCta = await request('PUT', '/api/admin/settings', {
      ...originalSettings,
      header_cta_url: 'javascript:alert(1)'
    });
    const invalidBookingUrl = await request('PUT', '/api/admin/settings', {
      ...originalSettings,
      project_availability: false,
      booking_url: 'http://cal.example.com/discovery'
    });
    const oversizedNowUpdate = await request('PUT', '/api/admin/settings', {
      ...originalSettings,
      now_learning: 'x'.repeat(3001)
    });
    const restoreSettings = await request('PUT', '/api/admin/settings', originalSettings);
    assert(availabilityUpdate.status === 200, 'Admin can save availability and a calendar booking URL');
    assert(
      updatedAvailability.body.data.contact_phone === '+9779865438982'
        && updatedAvailability.body.data.address === 'Dolakha,Nepal',
      'Public settings expose the updated contact phone and Nepal location'
    );
    assert(updatedAvailability.body.data.project_availability === false, 'Public settings expose the saved unavailable status');
    assert(updatedAvailability.body.data.booking_url === 'https://cal.example.com/discovery', 'Public settings expose the saved calendar booking URL');
    assert(updatedAvailability.body.data.header_cta_text === 'Explore AI' && updatedAvailability.body.data.header_cta_url === '/chat', 'Header CTA is persisted in public site settings');
    assert(updatedAvailability.body.data.cookie_gate_enabled === false, 'Admin can disable the robot verification and cookie banner');
    assert(updatedAvailability.body.data.cookie_gate_title === 'Please verify first', 'Admin can customize the verification banner copy');
    assert(updatedAvailability.body.data.install_prompt_title === 'Install my portfolio'
      && updatedAvailability.body.data.install_prompt_button_text === 'Add to device', 'Admin can customize the install prompt');
    assert(updatedAvailability.body.data.navigation_links[0].label === 'Start', 'Navigation labels and ordering persist to public settings');
    assert(updatedAvailability.body.data.footer_links[0].href === '/now', 'Footer links accept the Now page route');
    assert(
      updatedNowContent.body.data.now_learning === 'Learning database design.'
        && updatedNowContent.body.data.now_building === 'Building a portfolio Now page.'
        && updatedNowContent.body.data.now_looking_for === 'Open to thoughtful collaborations.',
      'Admin can publish learning, building, and collaboration updates to the Now page'
    );
    assert(invalidNavigation.status === 400, 'CMS rejects navigation links to unsafe or unknown routes');
    assert(invalidHeaderCta.status === 400, 'CMS rejects unsafe header CTA destinations');
    assert(invalidBookingUrl.status === 400, 'Insecure calendar booking URLs are rejected');
    assert(oversizedNowUpdate.status === 400, 'Now page sections reject content over 3000 characters');
    assert(restoreSettings.status === 200, 'Original website settings are restored after availability checks');

    const shareImageBoundary = `share-image-${Date.now()}`;
    const shareImagePng = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lVQAAAAASUVORK5CYII=',
      'base64'
    );
    const shareImageUploadBody = Buffer.concat([
      Buffer.from(`--${shareImageBoundary}\r\nContent-Disposition: form-data; name="image"; filename="share-banner.png"\r\nContent-Type: image/png\r\n\r\n`),
      shareImagePng,
      Buffer.from(`\r\n--${shareImageBoundary}--\r\n`)
    ]);
    const shareImageUpload = await request('POST', '/api/upload', shareImageUploadBody, {
      'Content-Type': `multipart/form-data; boundary=${shareImageBoundary}`
    });
    assert(shareImageUpload.status === 201, 'Admin can upload a social sharing banner image');
    createdShareImageAssetId = Number(shareImageUpload.body.url.split('/').pop());
    const publishShareImage = await request('PUT', '/api/admin/homepage/banner', {
      share_image_url: shareImageUpload.body.url
    });
    const publishedShareSettings = await request('GET', '/api/settings/homepage');
    const sharePreviewHome = await request('GET', '/');
    const invalidShareImage = await request('PUT', '/api/admin/homepage/banner', {
      share_image_url: 'https://example.com/banner.png'
    });
    const restoreShareSettings = await request('PUT', '/api/admin/homepage/banner', {
      share_image_urls: originalHomepageContent.share_image_urls || []
    });
    assert(publishShareImage.status === 200
      && publishedShareSettings.body.data.share_image_url === shareImageUpload.body.url,
    'Uploaded homepage banner is saved through Homepage Content Management');
    assert(sharePreviewHome.body.includes(`property="og:image" content="${baseUrl}${shareImageUpload.body.url}"`)
      && sharePreviewHome.body.includes(`name="twitter:image" content="${baseUrl}${shareImageUpload.body.url}"`),
    'Homepage sharing metadata uses the configured banner image');
    const invalidBannerHomepage = await request('GET', '/api/settings/homepage');
    assert(invalidShareImage.status === 400, 'Homepage CMS only accepts banner images uploaded through the admin panel');
    assert(restoreShareSettings.status === 200 && invalidBannerHomepage.body.data.share_image_url === (originalHomepageContent.share_image_url || ''),
      'Original homepage banner is restored after banner checks');
    assert(sharePreviewHome.body.includes('id="homepage-display-banner-section"'), 'Homepage includes its inline visitor banner section');

    const secondShareImageUpload = await request('POST', '/api/upload', shareImageUploadBody, {
      'Content-Type': `multipart/form-data; boundary=${shareImageBoundary}`
    });
    assert(secondShareImageUpload.status === 201, 'Admin can upload an additional homepage banner image');
    createdSecondShareImageAssetId = Number(secondShareImageUpload.body.url.split('/').pop());
    const bannerGalleryUrls = [shareImageUpload.body.url, secondShareImageUpload.body.url];
    const publishBannerGallery = await request('PUT', '/api/admin/homepage/banner', {
      share_image_urls: bannerGalleryUrls
    });
    const publishedBannerGallery = await request('GET', '/api/settings/homepage');
    const invalidBannerGallery = await request('PUT', '/api/admin/homepage/banner', {
      share_image_urls: Array(11).fill(shareImageUpload.body.url)
    });
    const restoreBannerGallery = await request('PUT', '/api/admin/homepage/banner', {
      share_image_urls: originalHomepageContent.share_image_urls || []
    });
    assert(publishBannerGallery.status === 200
      && JSON.stringify(publishedBannerGallery.body.data.share_image_urls) === JSON.stringify(bannerGalleryUrls),
    'Homepage CMS publishes and returns multiple ordered banner images');
    assert(invalidBannerGallery.status === 400, 'Homepage banner gallery enforces its 10-image limit');
    assert(restoreBannerGallery.status === 200, 'Original homepage banner gallery is restored after slideshow checks');

    const uploadBoundary = `resume-${Date.now()}`;
    const resumePdf = Buffer.from('%PDF-1.4\nPortfolio test résumé\n%%EOF\n');
    const resumeUploadBody = Buffer.concat([
      Buffer.from(`--${uploadBoundary}\r\nContent-Disposition: form-data; name="resume"; filename="test-resume.pdf"\r\nContent-Type: application/pdf\r\n\r\n`),
      resumePdf,
      Buffer.from(`\r\n--${uploadBoundary}--\r\n`)
    ]);
    const resumeUpload = await request('POST', '/api/upload/resume', resumeUploadBody, {
      'Content-Type': `multipart/form-data; boundary=${uploadBoundary}`
    });
    assert(resumeUpload.status === 201, 'Admin can upload a PDF résumé');
    createdResumeAssetId = Number(resumeUpload.body.url.split('/').pop());
    const publishResume = await request('PUT', '/api/admin/settings', {
      ...originalSettings,
      resume_url: resumeUpload.body.url
    });
    const publishedResume = await request('GET', '/api/settings');
    const downloadedResume = await request('GET', resumeUpload.body.url);
    assert(publishResume.status === 200 && publishedResume.body.data.resume_url === resumeUpload.body.url, 'Uploaded résumé can be published through settings');
    assert(downloadedResume.status === 200 && downloadedResume.headers['content-type'] === 'application/pdf', 'Published résumé is served as a PDF download');
    assert(downloadedResume.headers['content-disposition'].includes('attachment'), 'Résumé download uses attachment disposition');
    const restoreResumeSettings = await request('PUT', '/api/admin/settings', originalSettings);
    assert(restoreResumeSettings.status === 200, 'Original résumé setting is restored after upload checks');

    // Check /api/auth/me
    const meRes = await request('GET', '/api/auth/me');
    assert(meRes.status === 200, 'Authenticated /api/auth/me returns 200');
    assert(meRes.body.user.role === 'admin', 'User has admin role');

    const localFileProject = await request('POST', '/api/admin/projects', {
      title: 'Invalid Local Image Project',
      description: 'A local deployment file must not be saved as a persistent project image.',
      image: '/uploads/project-cover.jpg'
    });
    const missingAssetProject = await request('POST', '/api/admin/projects', {
      title: 'Missing Asset Project',
      description: 'A missing database image must not be saved as a project image.',
      image: '/api/upload/987654321'
    });
    assert(localFileProject.status === 400, 'Project images reject deployment-local file paths');
    assert(missingAssetProject.status === 400, 'Project images reject missing persistent uploads');

    const projectImageUrl = `/api/upload/${createdShareImageAssetId}`;
    const adminProjects = await request('POST', '/api/admin/projects', {
      title: 'Integration Test Project',
      description: 'Project created by the integration test suite.',
      image: projectImageUrl,
      tech_stack: ['HTML', 'JavaScript'],
      problem_statement: 'A test problem statement.',
      solution: 'A test solution.',
      impact: 'A test impact statement.',
      architecture: 'A test architecture decision.',
      is_published: false
    });
    assert(adminProjects.status === 201, 'Admin can create a project');
    createdProjectId = adminProjects.body.id;
    const projectList = await request('GET', '/api/admin/projects');
    assert(projectList.body.data.some(project => String(project.id) === String(createdProjectId)), 'Admin project appears in project management');
    const publishProject = await request('PUT', `/api/admin/projects/${createdProjectId}`, {
      title: 'Integration Test Project',
      description: 'Project published by the integration test suite.',
      image: projectImageUrl,
      tech_stack: ['HTML', 'JavaScript'],
      problem_statement: 'A test problem statement.',
      solution: 'A test solution.',
      impact: 'A test impact statement.',
      architecture: 'A test architecture decision.',
      is_published: true
    });
    assert(publishProject.status === 200, 'Admin can publish and edit a project');
    const visibleProjects = await request('GET', '/api/projects');
    const visibleProject = visibleProjects.body.data.find(project => String(project.id) === String(createdProjectId));
    assert(visibleProject, 'Published project appears publicly');
    const persistentProjectImage = await requestBuffer('GET', visibleProject.image);
    assert(
      visibleProject.image === projectImageUrl
        && persistentProjectImage.status === 200
        && persistentProjectImage.headers['content-type'] === 'image/png'
        && persistentProjectImage.body.equals(shareImagePng),
      'Project cover image remains retrievable from persistent database storage after publishing'
    );
    assert(visibleProject.problem_statement && visibleProject.solution && visibleProject.impact && visibleProject.architecture, 'Public project includes its saved case-study fields');
    const projectStructuredPage = await request('GET', '/projects.html');
    assert(projectStructuredPage.body.includes('Integration Test Project') && projectStructuredPage.body.includes('A test architecture decision.'), 'Project case study details are included in crawlable structured data');

    const albumCreate = await request('POST', '/api/admin/album', {
      image: '/api/upload/987654321',
      caption: 'A memory from the integration test.',
      display_order: 20,
      is_published: false
    });
    assert(albumCreate.status === 201, 'Admin can create an unpublished album photo');
    createdAlbumPhotoId = albumCreate.body.id;
    const unpublishedAlbum = await request('GET', '/api/album');
    assert(!unpublishedAlbum.body.data.some(photo => String(photo.id) === String(createdAlbumPhotoId)), 'Unpublished album photo remains private');
    const adminAlbum = await request('GET', '/api/admin/album');
    assert(adminAlbum.body.data.some(photo => String(photo.id) === String(createdAlbumPhotoId)), 'Admin can view unpublished album photos');

    const publishAlbumPhoto = await request('PUT', `/api/admin/album/${createdAlbumPhotoId}`, {
      image: '/api/upload/987654321',
      caption: 'A published memory.',
      display_order: 3,
      is_published: true
    });
    assert(publishAlbumPhoto.status === 200, 'Admin can edit and publish an album photo');
    const visibleAlbum = await request('GET', '/api/album');
    assert(visibleAlbum.body.data.some(photo => String(photo.id) === String(createdAlbumPhotoId) && photo.caption === 'A published memory.'), 'Published album photo and caption appear publicly');
    const invalidAlbumPhoto = await request('POST', '/api/admin/album', {
      image: 'javascript:alert(1)',
      caption: 'Invalid image URL',
      display_order: 0,
      is_published: true
    });
    assert(invalidAlbumPhoto.status === 400, 'Album rejects unsafe image URLs');

    const pendingTestimonials = await request('GET', '/api/admin/testimonials');
    assert(pendingTestimonials.status === 200 && pendingTestimonials.body.data.some(item => String(item.id) === String(submittedTestimonialId)), 'Admin can review the submitted testimonial');
    const createAdminTestimonial = await request('POST', '/api/admin/testimonials', {
      author_name: 'CMS Testimonial',
      author_email: `cms-testimonial-${Date.now()}@domain.com`,
      author_role: 'Customer',
      company: 'CMS Test Company',
      content: 'An administrator-created testimonial used to verify persistent CMS editing.',
      photo_url: '',
      status: 'approved',
      display_order: 1
    });
    assert(createAdminTestimonial.status === 201, 'Admin can create and publish a testimonial');
    createdAdminTestimonialId = createAdminTestimonial.body.id;
    const editAdminTestimonial = await request('PUT', `/api/admin/testimonials/${createdAdminTestimonialId}`, {
      author_name: 'CMS Testimonial Updated',
      author_email: `cms-testimonial-${Date.now()}@domain.com`,
      author_role: 'Customer',
      company: 'CMS Test Company',
      content: 'An edited administrator-created testimonial verifies persistent CMS editing.',
      photo_url: '',
      status: 'approved',
      display_order: 2
    });
    const publicEditedTestimonials = await request('GET', '/api/testimonials');
    assert(editAdminTestimonial.status === 200, 'Admin can edit testimonial content and display order');
    assert(
      publicEditedTestimonials.body.data.some(item => item.author_name === 'CMS Testimonial Updated'),
      'Published testimonial edits are reflected by the public API'
    );
    const approveTestimonial = await request('PATCH', `/api/admin/testimonials/${submittedTestimonialId}/status`, { status: 'approved' });
    assert(approveTestimonial.status === 200, 'Admin can approve a testimonial');
    const approvedTestimonials = await request('GET', '/api/testimonials');
    assert(approvedTestimonials.body.data.some(item => String(item.id) === String(submittedTestimonialId)), 'Approved testimonial becomes public');
    await request('DELETE', `/api/admin/testimonials/${submittedTestimonialId}`);
    await request('DELETE', `/api/admin/testimonials/${createdAdminTestimonialId}`);
    await request('DELETE', `/api/admin/projects/${createdProjectId}`);
    const deleteAlbumPhoto = await request('DELETE', `/api/admin/album/${createdAlbumPhotoId}`);
    assert(deleteAlbumPhoto.status === 200, 'Admin can delete an album photo');

    // 9. Admin Dashboard & Operations
    console.log('\n--- 9. Admin Dashboard & Moderation Execution ---');
    const dashboard = await request('GET', '/api/admin/dashboard');
    assert(dashboard.status === 200, 'Admin dashboard returns 200');
    assert(dashboard.body.stats.total_blogs > 0, 'Total blogs stat is populated');
    assert(dashboard.body.stats.total_views > 0, 'Total views stat is populated');
    assert(dashboard.body.stats.pending_comments > 0, 'Pending comments count is tracked');
    const engagement = await request('GET', '/api/admin/analytics');
    assert(engagement.status === 200 && engagement.body.data.project_opens > 0, 'Admin dashboard receives aggregate portfolio engagement');

    // Admin approves the submitted comment
    const adminComments = await request('GET', '/api/admin/comments?status=pending');
    assert(adminComments.status === 200, 'Admin pending comments fetched');
    const targetComment = adminComments.body.data.find(c => c.id === submittedCommentId);
    assert(targetComment !== undefined, 'Target submitted comment found in admin pending list');
    assert(Object.prototype.hasOwnProperty.call(targetComment, 'admin_reply'), 'Admin comment moderation includes admin reply content');

    const approveRes = await request('PATCH', `/api/admin/comments/${submittedCommentId}/status`, {
      status: 'approved'
    });
    assert(approveRes.status === 200, 'Comment approved by admin');

    // Verify comment is NOW visible on public frontend
    const publicCommentsNow = await request('GET', `/api/blogs/${testBlogId}/comments`);
    assert(publicCommentsNow.body.data.length === initialCommentCount + 1, 'Approved comment is now visible publicly');
    const adminCommentReply = await request('PUT', `/api/admin/comments/${submittedCommentId}/reply`, {
      reply: 'Thank you for your thoughtful comment.'
    });
    const commentsWithAdminReply = await request('GET', `/api/blogs/${testBlogId}/comments`);
    assert(adminCommentReply.status === 200, 'Admin can reply to an article comment');
    const nonAdminCommentReplyUpdate = await request('PUT', `/api/admin/comments/${submittedCommentId}/reply`, {
      reply: 'Normal users must not edit this private reply.'
    }, { Authorization: `Bearer ${standardUserToken}` });
    assert(
      [401, 403].includes(nonAdminCommentReplyUpdate.status),
      'Normal user accounts cannot edit private article-comment replies'
    );
    assert(
      !Object.prototype.hasOwnProperty.call(
        commentsWithAdminReply.body.data.find(comment => comment.id === submittedCommentId) || {},
        'admin_reply'
      ),
      'Saved admin comment replies are never included in public comment responses'
    );
    const privateCommentReply = await request('GET', '/api/admin/comments?status=approved');
    assert(
      privateCommentReply.body.data.find(comment => comment.id === submittedCommentId)?.admin_reply
        === 'Thank you for your thoughtful comment.',
      'Admin comment moderation retains private reply access'
    );
    const tooLongCommentReply = await request('PUT', `/api/admin/comments/${submittedCommentId}/reply`, {
      reply: 'x'.repeat(2001)
    });
    assert(tooLongCommentReply.status === 400, 'Admin comment replies enforce the 2000-character limit');

    // 10. Admin Contact Messages
    console.log('\n--- 10. Admin Contact Inbox ---');
    const messages = await request('GET', '/api/admin/messages');
    assert(messages.status === 200, 'Admin messages fetched');
    assert(messages.body.data.length > 0, 'Messages list returned');
    const unreadCount = messages.body.counts.unread;
    assert(unreadCount > 0, 'Unread messages count tracked in database');

    console.log('\n🎉 ALL API INTEGRATION TESTS PASSED PERFECTLY!\n');
  } catch (err) {
    console.error('Test execution failed:', err);
    process.exit(1);
  } finally {
    for (const visitorKey of testVisitorKeys) {
      await db.query('DELETE FROM portfolio_visits WHERE visitor_key = $1', [visitorKey]).catch(error => {
        console.error('Failed to clean up the visitor analytics test record:', error.message);
      });
    }
    if (createdResumeAssetId) {
      await db.query('DELETE FROM uploaded_assets WHERE id = $1', [createdResumeAssetId]).catch(error => {
        console.error('Failed to clean up the résumé test asset:', error.message);
      });
    }
    if (createdShareImageAssetId) {
      await db.query('DELETE FROM uploaded_assets WHERE id = $1', [createdShareImageAssetId]).catch(error => {
        console.error('Failed to clean up the social sharing image test asset:', error.message);
      });
    }
    if (createdSecondShareImageAssetId) {
      await db.query('DELETE FROM uploaded_assets WHERE id = $1', [createdSecondShareImageAssetId]).catch(error => {
        console.error('Failed to clean up the second homepage banner test asset:', error.message);
      });
    }
    if (server) {
      server.close();
    }
  }
}

runTests();
