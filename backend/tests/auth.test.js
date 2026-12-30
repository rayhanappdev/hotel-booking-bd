const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startTestServer, loginAs } = require('./helpers');
const { hashPassword, verifyPassword, createBookingCode } = require('../src/utils/security');
const { normalizeBdPhone } = require('../src/utils/validate');

let ctx;
before(async () => { ctx = await startTestServer(); });
after(async () => { await ctx.close(); });

test('health and meta endpoints respond', async () => {
  const health = await ctx.request('GET', '/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.json.app, 'ThakunBD');
  const meta = await ctx.request('GET', '/api/meta');
  assert.equal(meta.json.demo, true);
  assert.ok(meta.json.amenities.includes('Free Wi-Fi'));
  assert.equal(meta.json.demoAccounts.length, 2);
});

test('scrypt hashing verifies and rejects wrong passwords', () => {
  const stored = hashPassword('secret123');
  assert.ok(!stored.includes('secret123'));
  assert.equal(verifyPassword('secret123', stored), true);
  assert.equal(verifyPassword('wrong', stored), false);
});

test('BD phone validation accepts local and +880 forms only', () => {
  assert.equal(normalizeBdPhone('01712345678'), '01712345678');
  assert.equal(normalizeBdPhone('+8801712345678'), '01712345678');
  assert.equal(normalizeBdPhone('01212345678'), null);
  assert.equal(normalizeBdPhone('12345'), null);
});

test('booking codes look like TBDxxxxxx', () => {
  assert.match(createBookingCode(), /^TBD[A-Z2-9]{6}$/);
});

test('register creates a guest and returns a token', async () => {
  const res = await ctx.request('POST', '/api/auth/register', {
    body: { name: 'Test Guest', email: 'test@example.com', phone: '01712345678', password: 'secret123' },
  });
  assert.equal(res.status, 201);
  assert.ok(res.json.token);
  assert.equal(res.json.user.role, 'guest');
  assert.equal(res.json.user.passwordHash, undefined);
});

test('register rejects duplicate email and bad phone', async () => {
  const dup = await ctx.request('POST', '/api/auth/register', {
    body: { name: 'Copy Cat', email: 'guest@thakunbd.demo', phone: '01799999999', password: 'secret123' },
  });
  assert.equal(dup.status, 409);
  const bad = await ctx.request('POST', '/api/auth/register', {
    body: { name: 'Bad Phone', email: 'bad@example.com', phone: '123', password: 'secret123' },
  });
  assert.equal(bad.status, 400);
});

test('login works for demo accounts and rejects wrong password', async () => {
  const ok = await ctx.request('POST', '/api/auth/login', { body: { email: 'admin@thakunbd.demo', password: 'admin123' } });
  assert.equal(ok.status, 200);
  assert.equal(ok.json.user.role, 'admin');
  const bad = await ctx.request('POST', '/api/auth/login', { body: { email: 'admin@thakunbd.demo', password: 'nope123' } });
  assert.equal(bad.status, 401);
});

test('me requires auth; profile update validates phone', async () => {
  const anon = await ctx.request('GET', '/api/auth/me');
  assert.equal(anon.status, 401);
  const token = await loginAs(ctx.request, 'guest@thakunbd.demo', 'guest123');
  const me = await ctx.request('GET', '/api/auth/me', { token });
  assert.equal(me.json.user.email, 'guest@thakunbd.demo');
  const upd = await ctx.request('PATCH', '/api/auth/profile', { token, body: { name: 'Demo Guest Updated' } });
  assert.equal(upd.json.user.name, 'Demo Guest Updated');
  const badPhone = await ctx.request('PATCH', '/api/auth/profile', { token, body: { phone: '999' } });
  assert.equal(badPhone.status, 400);
});

test('logout invalidates the session token', async () => {
  const token = await loginAs(ctx.request, 'guest@thakunbd.demo', 'guest123');
  await ctx.request('POST', '/api/auth/logout', { token });
  const me = await ctx.request('GET', '/api/auth/me', { token });
  assert.equal(me.status, 401);
});
