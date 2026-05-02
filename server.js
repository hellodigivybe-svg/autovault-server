const app = require("./app");
const connectDB = require("./configs/db");
const logger = require("./configs/logger");

// Connect to MongoDB
connectDB();

// ─── Start Server ────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  logger.info(`🚀 AutoVault server running on http://localhost:${PORT}`);
  logger.info(`📁 Environment: ${process.env.NODE_ENV}`);
  logger.info(`🌐 CORS origin: ${process.env.CLIENT_URL}`);
});
