const http = require('http');
const { app, startServer } = require('../server');
const db = require('../config/database');

let server;
let baseUrl;
let adminToken = '';
let testBlogId = null;
let testBlogSlug = '';
let submittedCommentId = null;
let submittedTestimonialId = null;
let createdProjectId = null;
let createdAlbumPhotoId = null;
let submittedContactId = null;
let createdResumeAssetId = null;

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
  const address = server.address();
  baseUrl = `http://localhost:${address.port}`;
  console.log(`🌐 Test server listening on ${baseUrl}\n`);

  try {
    const robots = await request('GET', '/robots.txt');
    assert(robots.status === 200 && robots.body.includes('/sitemap.xml'), 'Robots file advertises the sitemap');
    assert(robots.body.includes('Disallow: /admin/'), 'Robots file excludes the admin area');
    const sitemap = await request('GET', '/sitemap.xml');
    assert(sitemap.status === 200 && sitemap.body.includes('<urlset'), 'XML sitemap is served');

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
    const assistantIdentity = await request('POST', '/api/ai/chat', { question: 'Who developed this bot?' });
    assert(assistantIdentity.status === 200, 'AI assistant answers a public knowledge question');
    assert(assistantIdentity.body.data.answer.includes('Ghanashyam Budhathoki'), 'AI assistant grounds its developer attribution in portfolio knowledge');
    assert(assistantIdentity.body.data.sources.length > 0, 'AI assistant returns sources for retrieved knowledge');
    assert(assistantIdentity.body.data.sources[0].title === 'Assistant identity and creator', 'AI retrieval ranks the directly relevant identity note first');
    assert(
      assistantIdentity.body.data.sources.length === new Set(assistantIdentity.body.data.sources.map(source => source.title)).size,
      'AI assistant deduplicates citations for chunks from the same knowledge document'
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
    const unauthAiAdmin = await request('GET', '/api/admin/ai');
    assert(unauthAiAdmin.status === 401, 'AI control-center data requires admin authentication');

    // 2. Settings & Homepage Content
    console.log('\n--- 2. CMS Settings & Content ---');
    const settings = await request('GET', '/api/settings');
    assert(settings.status === 200, 'Settings endpoint returns 200');
    assert(settings.body.data.site_name, 'Site name is populated from database');

    const homepage = await request('GET', '/api/settings/homepage');
    assert(homepage.status === 200, 'Homepage endpoint returns 200');
    assert(homepage.body.data.hero_title, 'Hero title is populated from database');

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

    // Login with seeded admin
    const loginRes = await request('POST', '/api/auth/login', {
      email: 'admin@portfolio.com',
      password: 'Admin@123456'
    });
    assert(loginRes.status === 200, 'Admin login succeeded with 200');
    assert(loginRes.body.token, 'JWT token returned');
    adminToken = loginRes.body.token;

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
    const submittedInquiry = adminMessages.body.data.find(message => String(message.id) === String(submittedContactId));
    assert(submittedInquiry?.preferred_date, 'Admin inbox includes the preferred meeting date');
    assert(submittedInquiry?.preferred_time === '14:30' && submittedInquiry?.preferred_timezone === 'Asia/Kathmandu', 'Admin inbox includes requested time and visitor time zone');
    const inquiryDetail = await request('GET', `/api/admin/messages/${submittedContactId}`);
    assert(inquiryDetail.body.data.preferred_date && inquiryDetail.body.data.preferred_time === '14:30', 'Admin inquiry detail includes the preferred date and time');

    const originalSettings = settings.body.data;
    const availabilityUpdate = await request('PUT', '/api/admin/settings', {
      ...originalSettings,
      project_availability: false,
      booking_url: 'https://cal.example.com/discovery'
    });
    const updatedAvailability = await request('GET', '/api/settings');
    const invalidBookingUrl = await request('PUT', '/api/admin/settings', {
      ...originalSettings,
      project_availability: false,
      booking_url: 'http://cal.example.com/discovery'
    });
    const restoreSettings = await request('PUT', '/api/admin/settings', originalSettings);
    assert(availabilityUpdate.status === 200, 'Admin can save availability and a calendar booking URL');
    assert(updatedAvailability.body.data.project_availability === false, 'Public settings expose the saved unavailable status');
    assert(updatedAvailability.body.data.booking_url === 'https://cal.example.com/discovery', 'Public settings expose the saved calendar booking URL');
    assert(invalidBookingUrl.status === 400, 'Insecure calendar booking URLs are rejected');
    assert(restoreSettings.status === 200, 'Original website settings are restored after availability checks');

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

    const adminProjects = await request('POST', '/api/admin/projects', {
      title: 'Integration Test Project',
      description: 'Project created by the integration test suite.',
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
    const approveTestimonial = await request('PATCH', `/api/admin/testimonials/${submittedTestimonialId}/status`, { status: 'approved' });
    assert(approveTestimonial.status === 200, 'Admin can approve a testimonial');
    const approvedTestimonials = await request('GET', '/api/testimonials');
    assert(approvedTestimonials.body.data.some(item => String(item.id) === String(submittedTestimonialId)), 'Approved testimonial becomes public');
    await request('DELETE', `/api/admin/testimonials/${submittedTestimonialId}`);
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

    const approveRes = await request('PATCH', `/api/admin/comments/${submittedCommentId}/status`, {
      status: 'approved'
    });
    assert(approveRes.status === 200, 'Comment approved by admin');

    // Verify comment is NOW visible on public frontend
    const publicCommentsNow = await request('GET', `/api/blogs/${testBlogId}/comments`);
    assert(publicCommentsNow.body.data.length === initialCommentCount + 1, 'Approved comment is now visible publicly');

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
    if (createdResumeAssetId) {
      await db.query('DELETE FROM uploaded_assets WHERE id = $1', [createdResumeAssetId]).catch(error => {
        console.error('Failed to clean up the résumé test asset:', error.message);
      });
    }
    if (server) {
      server.close();
    }
  }
}

runTests();
