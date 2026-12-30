const { HttpError } = require('../utils/errors');
const { sendJson } = require('../utils/http');
function handleError(res, err) {
  if (err instanceof HttpError) return sendJson(res, err.status, { error: err.message, details: err.details || undefined });
  console.error(err);
  return sendJson(res, 500, { error: 'Internal server error' });
}
module.exports = { handleError };
