const http = require('http');
const { app, startServer } = require('../server');

let server;
let baseUrl;
let adminToken = '';
let testBlogId = null;
let testBlogSlug = '';
let submittedCommentId = null;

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
      req.write(typeof body === 'string' ? body : JSON.stringify(body));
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
    // 1. Health Check
    console.log('--- 1. Health & Configuration ---');
    const health = await request('GET', '/api/health');
    assert(health.status === 200, 'Health check returns 200 OK');
    assert(health.body.status === 'ok', 'Status is ok');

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

    // 4. Public Blogs
    console.log('\n--- 4. Public Blogs Listing & Detail ---');
    const blogs = await request('GET', '/api/blogs');
    assert(blogs.status === 200, 'Blogs endpoint returns 200');
    assert(blogs.body.data.length > 0, 'Published blogs returned');
    testBlogId = blogs.body.data[0].id;
    testBlogSlug = blogs.body.data[0].slug;
    const initialViews = blogs.body.data[0].view_count;

    const blogDetail = await request('GET', `/api/blogs/slug/${testBlogSlug}`);
    assert(blogDetail.status === 200, 'Blog detail returns 200');
    assert(blogDetail.body.data.slug === testBlogSlug, 'Blog slug matches');
    assert(Array.isArray(blogDetail.body.data.tags), 'Blog tags returned');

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
      message: 'Testing public contact form endpoint.'
    });
    assert(contactRes.status === 201, 'Contact message submitted with 201 Created');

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

    // Check /api/auth/me
    const meRes = await request('GET', '/api/auth/me');
    assert(meRes.status === 200, 'Authenticated /api/auth/me returns 200');
    assert(meRes.body.user.role === 'admin', 'User has admin role');

    // 9. Admin Dashboard & Operations
    console.log('\n--- 9. Admin Dashboard & Moderation Execution ---');
    const dashboard = await request('GET', '/api/admin/dashboard');
    assert(dashboard.status === 200, 'Admin dashboard returns 200');
    assert(dashboard.body.stats.total_blogs > 0, 'Total blogs stat is populated');
    assert(dashboard.body.stats.total_views > 0, 'Total views stat is populated');
    assert(dashboard.body.stats.pending_comments > 0, 'Pending comments count is tracked');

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
    if (server) {
      server.close();
    }
  }
}

runTests();
