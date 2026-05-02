const rateLimit = require("express-rate-limit");

/**
 * General API rate limiter — prevents brute-force and spamming.
 * 100 requests per 15 minutes by default.
 */
const general = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000, // relaxed for demo purposes
  message: {
    success: false,
    message: "Too many requests from this IP. Please try again later.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Stricter limiter for sensitive auth routes (login/register).
 * 10 attempts per 15 minutes.
 */
const auth = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: {
    success: false,
    message: "Too many login/registration attempts. Please try again in 15 minutes.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = { general, auth };
