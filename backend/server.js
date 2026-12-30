// ThakunBD server: REST API + static frontend, zero npm dependencies.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const env = require('./src/config/env');
const { createStore } = require('./src/models/store');
const { buildRouter } = require('./src/routes');
const { applyCors } = require('./src/middleware/cors');
const { attachUser } = require('./src/middleware/auth');
const { handleError } = require('./src/middleware/errorHandler');
const { sendJson, readJsonBody } = require('./src/utils/http');
const { notFound } = require('./src/utils/errors');

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.md': 'text/markdown; charset=utf-8',
};
function serveStatic(req, res, pathname) {
  const rel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const file = path.normalize(path.join(env.frontendDir, rel));
  if (!file.startsWith(path.normalize(env.frontendDir))) throw notFound('Not found');
  fs.readFile(file, (err, data) => {
    if (err) {
      fs.readFile(path.join(env.frontendDir, 'index.html'), (err2, index) => {
        if (err2) return handleError(res, notFound('Frontend not found'));
        res.writeHead(200, { 'Content-Type': MIME['.html'] }); res.end(index);
      });
      return;
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
}
function createServer(store = createStore()) {
  const router = buildRouter(store);
  return http.createServer(async (req, res) => {
    try {
      if (applyCors(req, res)) return;
      const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
      const pathname = url.pathname;
      if (!pathname.startsWith('/api/')) return serveStatic(req, res, pathname);
      attachUser(store, req);
      req.query = Object.fromEntries(url.searchParams.entries());
      req.body = ['POST', 'PUT', 'PATCH'].includes(req.method) ? await readJsonBody(req) : {};
      const matched = router.match(req.method, pathname);
      if (!matched) throw notFound(`No route for ${req.method} ${pathname}`);
      req.params = matched.params;
      const result = await matched.handler(req, res);
      if (result && !res.writableEnded) sendJson(res, result.status || 200, result.body);
    } catch (err) { handleError(res, err); }
  });
}
if (require.main === module) {
  const server = createServer();
  server.listen(env.port, env.host, () => {
    console.log(`ThakunBD running at http://${env.host}:${env.port} (demo data, in-memory)`);
  });
}
module.exports = { createServer };
