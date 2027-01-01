// Run with: npm test
const test = require('node:test');
const assert = require('node:assert');
const { openDb } = require('./db');
const { createApp } = require('./routes');

let server, base;
test.before(async () => {
  const app = createApp(openDb(':memory:'), { jwtSecret: 'x'.repeat(40), corsOrigin: '*', authLimit: 1000 });
  server = app.listen(0);
  base = `http://localhost:${server.address().port}`;
});
test.after(() => server.close());

const call = (path, { method = 'GET', body, token } = {}) =>
  fetch(base + path, { method, headers: { 'content-type': 'application/json', ...(token && { authorization: 'Bearer ' + token }) },
    body: body && JSON.stringify(body) }).then(async r => ({ status: r.status, data: await r.json() }));

const emptyWeek = () => Array.from({ length: 7 }, () => []);
const sample = () => { const w = emptyWeek(); w[0] = [{ start: '09:00', end: '10:30', task: 'Java coding', cat: 'study', doneOn: '' }]; return w; };

test('health check works', async () => assert.strictEqual((await call('/api/health')).data.ok, true));

test('register, duplicate, login', async () => {
  const user = { email: 'Ayan@Example.com', password: 'longenough1' };
  const first = await call('/api/auth/register', { method: 'POST', body: user });
  assert.strictEqual(first.status, 201);
  assert.ok(first.data.token);
  assert.strictEqual((await call('/api/auth/register', { method: 'POST', body: user })).status, 409);
  assert.strictEqual((await call('/api/auth/login', { method: 'POST', body: { ...user, password: 'wrongpass99' } })).status, 401);
  assert.strictEqual((await call('/api/auth/login', { method: 'POST', body: user })).status, 200);
  assert.strictEqual((await call('/api/auth/register', { method: 'POST', body: { email: 'bad', password: 'x' } })).status, 400);
});

test('week needs a token', async () => {
  assert.strictEqual((await call('/api/week')).status, 401);
  assert.strictEqual((await call('/api/week', { token: 'nonsense' })).status, 401);
});

test('save and load a week, with validation, and users are separate', async () => {
  const a = (await call('/api/auth/register', { method: 'POST', body: { email: 'a@test.com', password: 'password123' } })).data.token;
  const b = (await call('/api/auth/register', { method: 'POST', body: { email: 'b@test.com', password: 'password123' } })).data.token;
  assert.deepStrictEqual((await call('/api/week', { token: a })).data.week, emptyWeek());

  const bad = sample(); bad[0][0].end = '08:00';
  assert.strictEqual((await call('/api/week', { method: 'PUT', token: a, body: { week: bad } })).status, 400);
  assert.strictEqual((await call('/api/week', { method: 'PUT', token: a, body: { week: [[]] } })).status, 400);

  assert.strictEqual((await call('/api/week', { method: 'PUT', token: a, body: { week: sample() } })).status, 200);
  assert.deepStrictEqual((await call('/api/week', { token: a })).data.week, sample());
  assert.deepStrictEqual((await call('/api/week', { token: b })).data.week, emptyWeek());

  await call('/api/week', { method: 'PUT', token: a, body: { week: emptyWeek() } });
  assert.deepStrictEqual((await call('/api/week', { token: a })).data.week, emptyWeek());
});
