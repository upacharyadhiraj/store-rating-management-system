const prisma = require('../config/prisma');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const { verifyToken } = require('../utils/jwt');
const asyncHandler = require('../utils/asyncHandler');

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * Extracts and verifies JWT from either Authorization Bearer header or HttpOnly cookie.
 * When authenticating via cookie on state-changing methods, enforces custom header CSRF guard.
 */
const authenticate = asyncHandler(async (req, _res, next) => {
  let token = null;
  let usedCookieAuth = false;

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  } else if (req.cookies && req.cookies[env.COOKIE_NAME]) {
    token = req.cookies[env.COOKIE_NAME];
    usedCookieAuth = true;
  }

  if (!token) {
    throw new ApiError(401, 'Authentication required. Please log in.');
  }

  // CSRF defense for cookie-authenticated state-changing requests
  if (usedCookieAuth && MUTATING_METHODS.has(req.method)) {
    const csrfHeader = req.headers['x-requested-with'];
    if (csrfHeader !== 'XMLHttpRequest') {
      throw new ApiError(403, 'Missing or invalid CSRF protection header.');
    }
  }

  let decoded;
  try {
    decoded = verifyToken(token);
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw new ApiError(401, 'Session expired. Please log in again.');
    }
    throw new ApiError(401, 'Invalid authentication token.');
  }

  const user = await prisma.user.findUnique({
    where: { id: decoded.sub },
    select: {
      id: true,
      name: true,
      email: true,
      address: true,
      role: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!user) {
    throw new ApiError(401, 'Account no longer exists. Please log in again.');
  }

  req.user = user;
  next();
});

module.exports = authenticate;
