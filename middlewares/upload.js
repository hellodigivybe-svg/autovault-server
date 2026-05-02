const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { createError } = require("./errorHandler");

// Ensure upload directory exists
const UPLOAD_DIR = path.join(process.cwd(), "uploads");
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

/**
 * Storage configuration: Unique filenames to avoid collisions.
 */
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    const userId = req.user?._id || "guest";
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const ext = path.extname(file.originalname);
    cb(null, `doc-${userId}-${uniqueSuffix}${ext}`);
  },
});

/**
 * Filter: Only allow common document types and images.
 */
const fileFilter = (_req, file, cb) => {
  const allowedTypes = [
    "application/pdf",
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/heic",
  ];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      createError(
        415,
        "Unsupported file type. Please upload PDF, JPEG, PNG, or WebP."
      ),
      false
    );
  }
};

/**
 * Multer instance: Default limit 10MB.
 */
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: (parseInt(process.env.MAX_FILE_SIZE_MB, 10) || 10) * 1024 * 1024,
  },
});

module.exports = upload;
