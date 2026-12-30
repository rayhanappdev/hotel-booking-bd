// Small HTTP helpers: JSON responses and bounded JSON body parsing.
const { badRequest } = require('./errors');
function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(body) });
  res.end(body);
}
function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0;
    req.on('data', (chunk) => { size += chunk.length; if (size > 1024 * 1024) reject(badRequest('Request body too large')); else chunks.push(chunk); });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); } catch { reject(badRequest('Invalid JSON body')); }
    });
    req.on('error', reject);
  });
}
function paginate(items, query) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 20));
  const total = items.length;
  return { items: items.slice((page - 1) * limit, page * limit), pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } };
}
module.exports = { sendJson, readJsonBody, paginate };
