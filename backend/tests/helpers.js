// Test helpers: fresh store + a real HTTP server on an ephemeral port.
const { createStore } = require('../src/models/store');
const { createServer } = require('../server');
const { addDays, todayString } = require('../src/utils/dates');
async function startTestServer() {
  const store = createStore();
  const server = createServer(store);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  async function request(method, path, { body, token } = {}) {
    const res = await fetch(base + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const json = await res.json().catch(() => ({}));
    return { status: res.status, json };
  }
  return {
    store, base, request,
    tomorrow: addDays(todayString(), 1),
    inDays: (n) => addDays(todayString(), n),
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}
async function loginAs(request, email, password) {
  const { json } = await request('POST', '/api/auth/login', { body: { email, password } });
  return json.token;
}
module.exports = { startTestServer, loginAs };
