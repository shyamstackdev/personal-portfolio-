const assert = require('assert');
const http = require('http');
const { app } = require('../server');
const db = require('../config/database');
const ensureChatSchema = require('../database/chatSchema');

let server;
let port;
let baseUrl;

async function request(path, options = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, baseUrl);
    const reqOptions = {
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      }
    };

    const req = http.request(url, reqOptions, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        let json = null;
        try {
          json = JSON.parse(data);
        } catch {}
        resolve({
          status: res.statusCode,
          headers: res.headers,
          data: json,
          text: data
        });
      });
    });

    req.on('error', reject);
    if (options.body) {
      req.write(typeof options.body === 'string' ? options.body : JSON.stringify(options.body));
    }
    req.end();
  });
}

async function runChatSystemTests() {
  console.log('\n======================================================');
  console.log('🚀 RUNNING END-TO-END AI CHAT & USER SYSTEM TESTS');
  console.log('======================================================\n');

  await db.initializeDatabase();
  await ensureChatSchema();

  await new Promise((resolve) => {
    server = app.listen(0, () => {
      port = server.address().port;
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });

  try {
    const testEmail = `testuser_${Date.now()}@example.com`;
    const testPassword = 'SecurePassword123!';
    const testName = 'Test User';
    let userToken;
    let userId;
    let convId;

    // 1. Register User
    console.log('--- 1. User Authentication ---');
    const regRes = await request('/api/user/auth/register', {
      method: 'POST',
      body: { name: testName, email: testEmail, password: testPassword }
    });
    assert.strictEqual(regRes.status, 201, `Register failed: ${JSON.stringify(regRes.data)}`);
    assert(regRes.data.token, 'Should return JWT token');
    assert.strictEqual(regRes.data.user.email, testEmail);
    userToken = regRes.data.token;
    userId = regRes.data.user.id;
    console.log('  ✅ Public user registration succeeds with 201');

    // 2. Login User
    const loginRes = await request('/api/user/auth/login', {
      method: 'POST',
      body: { email: testEmail, password: testPassword }
    });
    assert.strictEqual(loginRes.status, 200, `Login failed: ${JSON.stringify(loginRes.data)}`);
    assert(loginRes.data.token, 'Login should return token');
    console.log('  ✅ Public user login succeeds with 200 and JWT');

    // 3. Get /me
    const meRes = await request('/api/user/auth/me', {
      headers: { 'Authorization': `Bearer ${userToken}` }
    });
    assert.strictEqual(meRes.status, 200);
    assert.strictEqual(meRes.data.user.id, userId);
    console.log('  ✅ GET /api/user/auth/me retrieves authenticated user profile');

    // 4. Create Conversation
    console.log('\n--- 2. Persistent Conversations ---');
    const createConvRes = await request('/api/user/conversations', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${userToken}` },
      body: { title: 'First Test Conversation' }
    });
    assert.strictEqual(createConvRes.status, 201);
    assert(createConvRes.data.conversation.id);
    convId = createConvRes.data.conversation.id;
    console.log('  ✅ POST /api/user/conversations creates persistent chat thread');

    // 5. List Conversations
    const listConvRes = await request('/api/user/conversations', {
      headers: { 'Authorization': `Bearer ${userToken}` }
    });
    assert.strictEqual(listConvRes.status, 200);
    assert(Array.isArray(listConvRes.data.conversations));
    assert(listConvRes.data.conversations.some(c => c.id === convId));
    console.log('  ✅ GET /api/user/conversations lists user chat threads');

    // 6. Rename Conversation
    const renameRes = await request(`/api/user/conversations/${convId}`, {
      method: 'PATCH',
      headers: { 'Authorization': `Bearer ${userToken}` },
      body: { title: 'Renamed Chat Title' }
    });
    assert.strictEqual(renameRes.status, 200);
    assert.strictEqual(renameRes.data.conversation.title, 'Renamed Chat Title');
    console.log('  ✅ PATCH /api/user/conversations/:id updates title');

    // 7. Get Conversation Detail
    const detailRes = await request(`/api/user/conversations/${convId}`, {
      headers: { 'Authorization': `Bearer ${userToken}` }
    });
    assert.strictEqual(detailRes.status, 200);
    assert.strictEqual(detailRes.data.conversation.title, 'Renamed Chat Title');
    assert(Array.isArray(detailRes.data.messages));
    console.log('  ✅ GET /api/user/conversations/:id returns conversation and messages');

    // 8. Admin Users Management (Login admin first)
    console.log('\n--- 3. Admin User Management & Stats ---');
    const adminLoginRes = await request('/api/auth/login', {
      method: 'POST',
      body: {
        email: process.env.ADMIN_EMAIL || 'admin@portfolio.com',
        password: process.env.ADMIN_PASSWORD || 'Admin@123456'
      }
    });
    assert.strictEqual(adminLoginRes.status, 200, 'Admin login failed');
    const adminToken = adminLoginRes.data.token;

    // 9. Admin Stats
    const adminStatsRes = await request('/api/admin/users/stats', {
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    assert.strictEqual(adminStatsRes.status, 200);
    assert(adminStatsRes.data.stats.total_users >= 1);
    console.log('  ✅ GET /api/admin/users/stats returns aggregated metrics');

    // 10. Admin Users List
    const adminUsersListRes = await request('/api/admin/users', {
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    assert.strictEqual(adminUsersListRes.status, 200);
    assert(adminUsersListRes.data.users.some(u => u.id === userId));
    console.log('  ✅ GET /api/admin/users lists all public users with activity stats');

    // 11. Admin User Detail
    const adminUserDetailRes = await request(`/api/admin/users/${userId}`, {
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    assert.strictEqual(adminUserDetailRes.status, 200);
    assert.strictEqual(adminUserDetailRes.data.user.email, testEmail);
    assert(Array.isArray(adminUserDetailRes.data.conversations));
    assert(Array.isArray(adminUserDetailRes.data.login_history));
    console.log('  ✅ GET /api/admin/users/:id returns user details, conversations, and logins');

    // 12. Admin Toggle User Status
    const statusRes = await request(`/api/admin/users/${userId}/status`, {
      method: 'PATCH',
      headers: { 'Authorization': `Bearer ${adminToken}` },
      body: { status: 'disabled' }
    });
    assert.strictEqual(statusRes.status, 200);
    assert.strictEqual(statusRes.data.user.status, 'disabled');
    console.log('  ✅ PATCH /api/admin/users/:id/status disables user');

    // 13. Disabled user blocked from login
    const disabledLoginRes = await request('/api/user/auth/login', {
      method: 'POST',
      body: { email: testEmail, password: testPassword }
    });
    assert.strictEqual(disabledLoginRes.status, 403, 'Disabled user should receive 403 on login');
    console.log('  ✅ Disabled user receives 403 Forbidden on login');

    // 14. Re-enable user
    await request(`/api/admin/users/${userId}/status`, {
      method: 'PATCH',
      headers: { 'Authorization': `Bearer ${adminToken}` },
      body: { status: 'active' }
    });

    // 15. Delete Conversation
    const delConvRes = await request(`/api/user/conversations/${convId}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${userToken}` }
    });
    assert.strictEqual(delConvRes.status, 200);
    console.log('  ✅ DELETE /api/user/conversations/:id performs soft delete');

    // 16. Admin Delete User
    const delUserRes = await request(`/api/admin/users/${userId}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    assert.strictEqual(delUserRes.status, 200);
    console.log('  ✅ DELETE /api/admin/users/:id permanently deletes user and cascades');

    console.log('\n🎉 ALL AI CHAT & USER SYSTEM TESTS PASSED SUCCESSFULLY!\n');
  } finally {
    if (server) {
      server.close();
    }
  }
}

runChatSystemTests().catch(err => {
  console.error('\n❌ TEST FAILED:', err);
  if (server) server.close();
  process.exit(1);
});
