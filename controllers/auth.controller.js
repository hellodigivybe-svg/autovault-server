const User = require("../models/User");
const { buildAuthPayload, verifyRefreshToken, signAccessToken } = require("../utils/jwt");
const { createError } = require("../middlewares/errorHandler");
const { sendSuccess } = require("../utils/helpers");
const { sendOtpEmail } = require("../utils/mail");
const crypto = require("crypto");

// ─── Helper: Generate 6-digit OTP ──────────────────────────────────────────
const generateOtp = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// ─── POST /api/auth/register ─────────────────────────────────────────────
const register = async (req, res, next) => {
  const { fullName, email, password } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    if (existing.isVerified) {
      return next(createError(409, "An account with that email already exists."));
    }
    // If not verified, we can overwrite/update it with new details
    existing.fullName = fullName;
    existing.password = password;
    const otp = generateOtp();
    existing.verificationOtp = otp;
    existing.verificationOtpExpires = Date.now() + 10 * 60 * 1000; // 10 mins
    await existing.save();
    await sendOtpEmail(existing.email, otp);
    return sendSuccess(res, { message: "Verification OTP sent to your email." }, 200);
  }

  const otp = generateOtp();
  const user = await User.create({
    fullName,
    email,
    password,
    role: "user",
    verificationOtp: otp,
    verificationOtpExpires: Date.now() + 10 * 60 * 1000,
  });

  await sendOtpEmail(user.email, otp);
  sendSuccess(res, { message: "Verification OTP sent to your email." }, 201);
};

// ─── POST /api/auth/verify-otp ───────────────────────────────────────────
const verifyOtp = async (req, res, next) => {
  const { email, otp } = req.body;

  if (!email || !otp) {
    return next(createError(400, "Email and OTP are required."));
  }

  const user = await User.findOne({
    email: email.toLowerCase(),
  }).select("+verificationOtp +verificationOtpExpires");

  if (!user) return next(createError(404, "User not found."));

  if (user.isVerified) {
    return next(createError(400, "Account is already verified."));
  }

  if (user.verificationOtp !== otp || user.verificationOtpExpires < Date.now()) {
    return next(createError(400, "Invalid or expired OTP."));
  }

  user.isVerified = true;
  user.verificationOtp = undefined;
  user.verificationOtpExpires = undefined;
  await user.save({ validateBeforeSave: false });

  const payload = buildAuthPayload(user);
  user.refreshToken = payload.refreshToken;
  await user.save({ validateBeforeSave: false });

  sendSuccess(res, payload, 200);
};

// ─── POST /api/auth/resend-otp ───────────────────────────────────────────
const resendOtp = async (req, res, next) => {
  const { email } = req.body;
  if (!email) return next(createError(400, "Email is required."));

  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) return next(createError(404, "User not found."));
  if (user.isVerified) return next(createError(400, "Account already verified."));

  const otp = generateOtp();
  user.verificationOtp = otp;
  user.verificationOtpExpires = Date.now() + 10 * 60 * 1000;
  await user.save({ validateBeforeSave: false });

  await sendOtpEmail(user.email, otp);
  sendSuccess(res, { message: "New OTP sent to your email." });
};

// ─── POST /api/auth/login ────────────────────────────────────────────────
const login = async (req, res, next) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() }).select(
    "+password +refreshToken"
  );

  if (!user || !(await user.comparePassword(password))) {
    return next(createError(401, "Incorrect email or password."));
  }

  if (!user.isVerified) {
    return next(createError(403, "Please verify your account first."));
  }

  if (!user.isActive) {
    return next(createError(403, "Your account has been deactivated."));
  }

  user.lastLogin = new Date();
  const payload = buildAuthPayload(user);
  user.refreshToken = payload.refreshToken;
  await user.save({ validateBeforeSave: false });

  sendSuccess(res, payload);
};

// ─── POST /api/auth/refresh ───────────────────────────────────────────────
const refresh = async (req, res, next) => {
  const { refreshToken } = req.body;
  if (!refreshToken) return next(createError(400, "Refresh token is required."));

  let decoded;
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch {
    return next(createError(401, "Invalid or expired refresh token."));
  }

  const user = await User.findById(decoded.id).select("+refreshToken");
  if (!user || user.refreshToken !== refreshToken) {
    return next(createError(401, "Refresh token is invalid or has been revoked."));
  }

  const accessToken = signAccessToken(user._id);
  sendSuccess(res, { accessToken });
};

// ─── POST /api/auth/logout ────────────────────────────────────────────────
const logout = async (req, res) => {
  await User.findByIdAndUpdate(req.user._id, { refreshToken: null });
  sendSuccess(res, null, 200);
};

// ─── GET /api/auth/me ─────────────────────────────────────────────────────
const getMe = async (req, res) => {
  const user = await User.findById(req.user._id);
  sendSuccess(res, {
    id: user._id.toString(),
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    createdAt: user.createdAt,
    lastLogin: user.lastLogin,
    isVerified: user.isVerified,
  });
};

// ─── PATCH /api/auth/me ───────────────────────────────────────────────────
const updateMe = async (req, res, next) => {
  const { fullName, email } = req.body;

  if (req.body.password) {
    return next(createError(400, "Use /change-password to update your password."));
  }

  const updates = {};
  if (fullName) updates.fullName = fullName.trim();
  if (email) {
    const taken = await User.findOne({
      email: email.toLowerCase(),
      _id: { $ne: req.user._id },
    });
    if (taken) return next(createError(409, "That email is already in use."));
    updates.email = email.toLowerCase();
  }

  const user = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  });

  sendSuccess(res, {
    id: user._id.toString(),
    email: user.email,
    fullName: user.fullName,
    role: user.role,
  });
};

// ─── POST /api/auth/change-password ──────────────────────────────────────
const changePassword = async (req, res, next) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select("+password");
  if (!(await user.comparePassword(currentPassword))) {
    return next(createError(401, "Current password is incorrect."));
  }

  user.password = newPassword;
  await user.save();

  const payload = buildAuthPayload(user);
  user.refreshToken = payload.refreshToken;
  await user.save({ validateBeforeSave: false });

  sendSuccess(res, payload);
};

module.exports = {
  register,
  login,
  refresh,
  logout,
  getMe,
  updateMe,
  changePassword,
  verifyOtp,
  resendOtp,
};
