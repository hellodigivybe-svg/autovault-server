const express = require("express");
const { body } = require("express-validator");
const router = express.Router();

const {
  register,
  login,
  refresh,
  logout,
  getMe,
  updateMe,
  changePassword,
  verifyOtp,
  resendOtp,
} = require("../controllers/auth.controller");
const { protect } = require("../middlewares/auth");
const validate = require("../middlewares/validate");

// ── Validation chains ───────────────────────────────────────────────────
const registerValidation = [
  body("fullName").trim().notEmpty().withMessage("Full name is required."),
  body("email")
    .isEmail()
    .withMessage("Please enter a valid email address.")
    .normalizeEmail({ gmail_remove_dots: false }),
  body("password")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters."),
];

const loginValidation = [
  body("email")
    .isEmail()
    .withMessage("Please enter a valid email.")
    .normalizeEmail({ gmail_remove_dots: false }),
  body("password").notEmpty().withMessage("Password is required."),
];

const verifyOtpValidation = [
  body("email")
    .isEmail()
    .withMessage("Invalid email.")
    .normalizeEmail({ gmail_remove_dots: false }),
  body("otp").isLength({ min: 6, max: 6 }).withMessage("OTP must be 6 digits."),
];

const changePasswordValidation = [
  body("currentPassword").notEmpty().withMessage("Current password is required."),
  body("newPassword")
    .isLength({ min: 6 })
    .withMessage("New password must be at least 6 characters."),
];

// ── Public routes ────────────────────────────────────────────────────────
router.post("/register", registerValidation, validate, register);
router.post("/verify-otp", verifyOtpValidation, validate, verifyOtp);
router.post("/resend-otp", [body("email").isEmail().normalizeEmail({ gmail_remove_dots: false })], validate, resendOtp);
router.post("/login", loginValidation, validate, login);
router.post("/refresh", refresh);

// ── Protected routes ─────────────────────────────────────────────────────
router.use(protect);
router.post("/logout", logout);
router.get("/me", getMe);
router.patch("/me", updateMe);
router.post("/change-password", changePasswordValidation, validate, changePassword);

module.exports = router;
