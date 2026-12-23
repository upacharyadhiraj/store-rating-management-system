/**
 * Comprehensive end-to-end API smoke test suite for Store Rating Management System.
 * Run against a live running backend server: `node tests/api.smoke.test.js`
 *
 * Tests all 17 required functional & security scenarios and cleans up created test records.
 */

const assert = require('node:assert/strict');
require('dotenv').config();
const { PrismaClient } = require('@prisma/client');

const BASE_URL = process.env.TEST_BASE_URL || `http://localhost:${process.env.PORT || 5000}/api`;
const prisma = new PrismaClient();

async function request(path, { method = 'GET', body, token, headers = {} } = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  return { status: res.status, data: json, headers: res.headers };
}

const UNIQUE = Date.now();
const TEST_USER_EMAIL = `smoke.user.${UNIQUE}@storerate.dev`;
const TEST_OWNER_EMAIL = `smoke.owner.${UNIQUE}@storerate.dev`;
const TEST_STORE_EMAIL = `smoke.store.${UNIQUE}@storerate.dev`;

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    passed += 1;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`  FAIL  ${name}`);
    console.error(`        ${err.message}`);
  }
}

async function run() {
  console.log(`\nRunning API Smoke Tests against ${BASE_URL}\n`);

  let adminToken = '';
  let ownerToken = '';
  let userToken = '';
  let secondUserToken = '';
  let createdOwnerId = '';
  let createdStoreId = '';
  let createdRatingId = '';

  try {
    await test('1. Health check returns 200 and database connected', async () => {
      const res = await request('/health');
      assert.equal(res.status, 200);
      assert.equal(res.data.database, 'connected');
    });

    await test('2. Unauthorized API access rejected with 401', async () => {
      const res = await request('/admin/dashboard');
      assert.equal(res.status, 401);
      const res2 = await request('/stores');
      assert.equal(res2.status, 401);
      const res3 = await request('/owner/dashboard');
      assert.equal(res3.status, 401);
    });

    await test('3. Validation rejects weak password and short name on register', async () => {
      const shortName = await request('/auth/register', {
        method: 'POST',
        body: {
          name: 'Too Short Name',
          email: TEST_USER_EMAIL,
          address: '123 Main Street',
          password: 'Password@1',
        },
      });
      assert.equal(shortName.status, 400);

      const weakPass = await request('/auth/register', {
        method: 'POST',
        body: {
          name: 'Valid Long Customer Test Name',
          email: TEST_USER_EMAIL,
          address: '123 Main Street',
          password: 'weakpassword',
        },
      });
      assert.equal(weakPass.status, 400);
    });

    await test('4. Public registration creates NORMAL_USER only (ignores role spoofing)', async () => {
      const res = await request('/auth/register', {
        method: 'POST',
        body: {
          name: 'Automated Smoke Test Customer User',
          email: TEST_USER_EMAIL,
          address: '101 Test Avenue, Bengaluru',
          password: 'Password@1',
          role: 'SYSTEM_ADMIN', // attempt privilege escalation
        },
      });
      assert.equal(res.status, 201);
      assert.equal(res.data.data.user.role, 'NORMAL_USER');
      assert.equal(res.data.data.user.password, undefined);
      secondUserToken = res.data.data.token;
    });

    await test('5. Duplicate email registration returns 409', async () => {
      const res = await request('/auth/register', {
        method: 'POST',
        body: {
          name: 'Duplicate Email Test Customer Name',
          email: TEST_USER_EMAIL,
          address: '101 Test Avenue, Bengaluru',
          password: 'Password@1',
        },
      });
      assert.equal(res.status, 409);
    });

    await test('6. Invalid login returns 401', async () => {
      const res = await request('/auth/login', {
        method: 'POST',
        body: { email: 'admin@storerate.dev', password: 'WrongPassword@9' },
      });
      assert.equal(res.status, 401);
    });

    await test('7. Admin, Normal User, and Store Owner login succeed', async () => {
      const adminRes = await request('/auth/login', {
        method: 'POST',
        body: { email: 'admin@storerate.dev', password: 'Admin@1234' },
      });
      assert.equal(adminRes.status, 200);
      assert.equal(adminRes.data.data.user.role, 'SYSTEM_ADMIN');
      adminToken = adminRes.data.data.token;

      const userRes = await request('/auth/login', {
        method: 'POST',
        body: { email: 'user@storerate.dev', password: 'User@1234' },
      });
      assert.equal(userRes.status, 200);
      assert.equal(userRes.data.data.user.role, 'NORMAL_USER');
      userToken = userRes.data.data.token;

      const ownerRes = await request('/auth/login', {
        method: 'POST',
        body: { email: 'owner@storerate.dev', password: 'Owner@1234' },
      });
      assert.equal(ownerRes.status, 200);
      assert.equal(ownerRes.data.data.user.role, 'STORE_OWNER');
      ownerToken = ownerRes.data.data.token;
    });

    await test('8. Role-based access blocks unauthorized cross-role API calls', async () => {
      assert.equal((await request('/admin/dashboard', { token: userToken })).status, 403);
      assert.equal((await request('/admin/dashboard', { token: ownerToken })).status, 403);
      assert.equal((await request('/owner/dashboard', { token: userToken })).status, 403);
      assert.equal((await request('/stores', { token: adminToken })).status, 403);
    });

    await test('9. Admin can fetch dashboard stats and create STORE_OWNER user', async () => {
      const dash = await request('/admin/dashboard', { token: adminToken });
      assert.equal(dash.status, 200);
      assert.ok(dash.data.data.summary.totalUsers >= 1);

      const newOwner = await request('/admin/users', {
        method: 'POST',
        token: adminToken,
        body: {
          name: 'Smoke Test Store Owner Account Name',
          email: TEST_OWNER_EMAIL,
          address: '55 Commerce Lane, Bengaluru',
          password: 'Owner@1234',
          role: 'STORE_OWNER',
        },
      });
      assert.equal(newOwner.status, 201);
      assert.equal(newOwner.data.data.user.role, 'STORE_OWNER');
      createdOwnerId = newOwner.data.data.user.id;
    });

    await test('10. Admin can create a store assigned to STORE_OWNER', async () => {
      const res = await request('/admin/stores', {
        method: 'POST',
        token: adminToken,
        body: {
          name: 'Smoke Test Flagship Retail Store',
          email: TEST_STORE_EMAIL,
          address: '88 Residency Road, Bengaluru',
          ownerId: createdOwnerId,
        },
      });
      assert.equal(res.status, 201);
      createdStoreId = res.data.data.store.id;
    });

    await test('11. Normal user can search stores by name and address', async () => {
      const byName = await request('/stores?search=Smoke%20Test%20Flagship', { token: userToken });
      assert.equal(byName.status, 200);
      assert.equal(byName.data.data.stores.length, 1);

      const byAddr = await request('/stores?address=Residency%20Road', { token: userToken });
      assert.equal(byAddr.status, 200);
      assert.ok(byAddr.data.data.stores.some((s) => s.id === createdStoreId));
    });

    await test('12. Rating submission works & invalid rating rejected', async () => {
      const badRating = await request('/ratings', {
        method: 'POST',
        token: userToken,
        body: { storeId: createdStoreId, rating: 6 },
      });
      assert.equal(badRating.status, 400);

      const res = await request('/ratings', {
        method: 'POST',
        token: userToken,
        body: { storeId: createdStoreId, rating: 4 },
      });
      assert.equal(res.status, 201);
      assert.equal(res.data.data.storeStats.averageRating, 4);
      createdRatingId = res.data.data.rating.id;
    });

    await test('13. Duplicate rating for same store is prevented (409)', async () => {
      const res = await request('/ratings', {
        method: 'POST',
        token: userToken,
        body: { storeId: createdStoreId, rating: 5 },
      });
      assert.equal(res.status, 409);
    });

    await test('14. IDOR protection prevents another user from modifying rating (403)', async () => {
      const res = await request(`/ratings/${createdRatingId}`, {
        method: 'PATCH',
        token: secondUserToken,
        body: { rating: 1 },
      });
      assert.equal(res.status, 403);
    });

    await test('15. Rating modification & average calculation work accurately', async () => {
      // Owner of rating updates 4 -> 5
      const upd = await request(`/ratings/${createdRatingId}`, {
        method: 'PATCH',
        token: userToken,
        body: { rating: 5 },
      });
      assert.equal(upd.status, 200);
      assert.equal(upd.data.data.storeStats.averageRating, 5);

      // Second user adds rating 3 -> average should be (5 + 3) / 2 = 4.00
      const add2 = await request('/ratings', {
        method: 'POST',
        token: secondUserToken,
        body: { storeId: createdStoreId, rating: 3 },
      });
      assert.equal(add2.status, 201);
      assert.equal(add2.data.data.storeStats.averageRating, 4);
      assert.equal(add2.data.data.storeStats.ratingCount, 2);
    });

    await test('16. Store owner cannot view another owner store ratings (IDOR 403)', async () => {
      const res = await request(`/owner/ratings?storeId=${createdStoreId}`, {
        token: ownerToken,
      });
      assert.equal(res.status, 403);

      const ownDash = await request('/owner/dashboard', { token: ownerToken });
      assert.equal(ownDash.status, 200);
      assert.ok(ownDash.data.data.summary.totalStores >= 1);
    });

    await test('17. Password change and login with new password succeed', async () => {
      const changeRes = await request('/auth/change-password', {
        method: 'PATCH',
        token: secondUserToken,
        body: {
          currentPassword: 'Password@1',
          newPassword: 'NewPassword@2',
        },
      });
      assert.equal(changeRes.status, 200);

      const oldLogin = await request('/auth/login', {
        method: 'POST',
        body: { email: TEST_USER_EMAIL, password: 'Password@1' },
      });
      assert.equal(oldLogin.status, 401);

      const newLogin = await request('/auth/login', {
        method: 'POST',
        body: { email: TEST_USER_EMAIL, password: 'NewPassword@2' },
      });
      assert.equal(newLogin.status, 200);
    });

    await test('18. Logout succeeds and clears auth cookie', async () => {
      const res = await request('/auth/logout', { method: 'POST' });
      assert.equal(res.status, 200);
      assert.equal(res.data.success, true);
    });
  } finally {
    // Cleanup temporary test data
    await prisma.store.deleteMany({ where: { email: TEST_STORE_EMAIL } });
    await prisma.user.deleteMany({
      where: { email: { in: [TEST_USER_EMAIL, TEST_OWNER_EMAIL] } },
    });
    await prisma.$disconnect();
  }

  console.log(`\nResults: ${passed} passed, ${failed} failed.\n`);
  if (failed > 0) process.exit(1);
}

run().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
