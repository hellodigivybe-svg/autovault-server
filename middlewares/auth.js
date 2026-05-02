const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { createError } = require("./errorHandler");

/**
 * Protect routes — verifies the Bearer JWT token or ?token query param.
 * Attaches `req.user` on success.
 */
const protect = async (req, res, next) => {
  let token;
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith("Bearer ")) {
    token = authHeader.split(" ")[1];
  } else if (req.query.token) {
    // Support token in query string for downloads/media
    token = req.query.token;
  }

  if (!token) {
    return next(createError(401, "Not authenticated. Please log in."));
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return next(createError(401, "Your session has expired. Please log in again."));
    }
    return next(createError(401, "Invalid token. Please log in again."));
  }

  const user = await User.findById(decoded.id).select("+passwordChangedAt");
  if (!user) {
    return next(createError(401, "The user belonging to this token no longer exists."));
  }

  if (!user.isActive) {
    return next(createError(403, "Your account has been deactivated."));
  }

  // Check if password was changed after the token was issued
  if (user.changedPasswordAfter(decoded.iat)) {
    return next(createError(401, "Password recently changed. Please log in again."));
  }

  req.user = user;
  next();
};

/**
 * Restrict to specific roles only.
 */
const restrictTo = (...roles) => {
  return (req, _res, next) => {
    if (!roles.includes(req.user.role)) {
      return next(
        createError(403, "You do not have permission to perform this action.")
      );
    }
    next();
  };
};

module.exports = { protect, restrictTo };
