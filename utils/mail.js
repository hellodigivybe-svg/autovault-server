const nodemailer = require("nodemailer");
const logger = require("../configs/logger");

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

/**
 * Send an OTP verification email.
 */
const sendOtpEmail = async (email, otp) => {
  const mailOptions = {
    from: `"AutoVault" <${process.env.SMTP_USER}>`,
    to: email,
    subject: "Verify your AutoVault account",
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
        <h2 style="color: #6366f1; text-align: center;">Welcome to AutoVault!</h2>
        <p>Thank you for signing up. Please use the following OTP to verify your account:</p>
        <div style="background: #f3f4f6; padding: 20px; text-align: center; border-radius: 8px; font-size: 32px; font-weight: bold; letter-spacing: 5px; color: #1f2937;">
          ${otp}
        </div>
        <p style="margin-top: 20px;">This OTP will expire in 10 minutes.</p>
        <p style="font-size: 12px; color: #9ca3af; margin-top: 40px; text-align: center;">
          If you didn't request this email, you can safely ignore it.
        </p>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    logger.info(`📧 OTP sent to ${email}`);
  } catch (error) {
    logger.error(`❌ Failed to send OTP to ${email}: ${error.message}`);
    throw new Error("Failed to send verification email.");
  }
};

module.exports = { sendOtpEmail };
