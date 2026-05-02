const { validationResult } = require("express-validator");
const { createError } = require("./errorHandler");

/**
 * Middleware to handle express-validator result and throw error if any.
 */
const validate = (req, _res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const message = errors
      .array()
      .map((err) => err.msg)
      .join(". ");
    return next(createError(422, message));
  }
  next();
};

module.exports = validate;
