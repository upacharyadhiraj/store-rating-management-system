const env = require('../config/env');
const ApiError = require('../utils/ApiError');

function notFoundHandler(req, _res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error.';
  let details = err.details || null;

  // Prisma known request errors
  if (err.code === 'P2002') {
    statusCode = 409;
    const fields = Array.isArray(err.meta?.target) ? err.meta.target.join(', ') : 'field';
    message = `A record with this ${fields} already exists.`;
    details = null;
  } else if (err.code === 'P2003') {
    statusCode = 400;
    message = 'Invalid reference to a related record.';
    details = null;
  } else if (err.code === 'P2025') {
    statusCode = 404;
    message = 'Requested record was not found.';
    details = null;
  } else if (err.code === 'P2023') {
    statusCode = 400;
    message = 'Invalid identifier format.';
    details = null;
  }

  // Malformed JSON payload
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    message = 'Invalid JSON payload.';
    details = null;
  }

  if (statusCode >= 500) {
    console.error('[SERVER ERROR]', err);
    if (env.IS_PROD) {
      message = 'An unexpected server error occurred.';
      details = null;
    }
  }

  const response = {
    success: false,
    message,
  };

  if (details) {
    response.errors = details;
  }

  if (!env.IS_PROD && statusCode >= 500 && err.stack) {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
