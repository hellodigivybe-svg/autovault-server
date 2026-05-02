const express = require("express");
const { body } = require("express-validator");
const router = express.Router();

const {
  getDocuments,
  uploadDocument,
  getDocument,
  updateDocument,
  deleteDocument,
  downloadDocument,
} = require("../controllers/document.controller");
const { protect } = require("../middlewares/auth");
const upload = require("../middlewares/upload");
const validate = require("../middlewares/validate");

// ── Validation ───────────────────────────────────────────────────────────
const uploadValidation = [
  body("vehicleId").notEmpty().withMessage("Vehicle ID is required."),
  body("type")
    .isIn(["RC Book", "Insurance", "PUC", "FC"])
    .withMessage("Invalid document type."),
];

// All routes are protected
router.use(protect);

router.route("/")
  .get(getDocuments)
  .post(upload.single("file"), uploadValidation, validate, uploadDocument);

router.get("/:id/download", downloadDocument);

router.route("/:id")
  .get(getDocument)
  .patch(upload.single("file"), updateDocument)
  .delete(deleteDocument);

module.exports = router;
