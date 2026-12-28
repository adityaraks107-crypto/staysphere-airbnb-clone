const jwt = require('jsonwebtoken');
const config = require('../config/env');
const { User } = require('../models');
const AppError = require('../utils/AppError');

/**
 * Generate a signed JWT for an authenticated user.
 */
function signToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role },
    config.jwt.secret,
    { expiresIn: config.jwt.expiresIn }
  );
}

/**
 * Extract Bearer token from the Authorization header.
 */
function extractBearerToken(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.slice(7).trim();
}

/**
 * Require a valid JWT and attach the authenticated user to req.user.
 */
async function protect(req, res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    return next(new AppError('Authentication required. Please provide a Bearer token.', 401));
  }

  let decoded;
  try {
    decoded = jwt.verify(token, config.jwt.secret);
  } catch (err) {
    return next(new AppError('Invalid or expired authentication token.', 401));
  }

  const user = await User.findByPk(decoded.sub);
  if (!user) {
    return next(new AppError('The user associated with this token no longer exists.', 401));
  }

  req.user = user;
  return next();
}

/**
 * Restrict route access to users holding one of the permitted roles.
 */
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          `Forbidden: requires role ${allowedRoles.join(' or ')}`,
          403
        )
      );
    }
    return next();
  };
}

module.exports = {
  signToken,
  protect,
  requireRole,
};
