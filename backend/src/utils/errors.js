// Typed HTTP errors so controllers/services stay declarative.
class HttpError extends Error {
  constructor(status, message, details) { super(message); this.status = status; this.details = details; }
}
const badRequest = (m, d) => new HttpError(400, m, d);
const unauthorized = (m = 'Login required') => new HttpError(401, m);
const forbidden = (m = 'You do not have permission for this action') => new HttpError(403, m);
const notFound = (m = 'Resource not found') => new HttpError(404, m);
const conflict = (m, d) => new HttpError(409, m, d);
module.exports = { HttpError, badRequest, unauthorized, forbidden, notFound, conflict };
