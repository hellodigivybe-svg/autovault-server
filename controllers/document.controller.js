const VehicleDocument = require("../models/VehicleDocument");
const Vehicle = require("../models/Vehicle");
const { createError } = require("../middlewares/errorHandler");
const { sendSuccess } = require("../utils/helpers");
const fs = require("fs");
const path = require("path");

/**
 * List documents for a user or a specific vehicle.
 */
const getDocuments = async (req, res) => {
  const { vehicleId } = req.query;
  const query = { userId: req.user._id };

  if (vehicleId) query.vehicleId = vehicleId;

  const docs = await VehicleDocument.find(query).sort("-uploadedAt");
  sendSuccess(res, docs);
};

/**
 * Upload a new document.
 */
const uploadDocument = async (req, res, next) => {
  if (!req.file) return next(createError(400, "Please upload a file."));

  const { vehicleId, type, issueDate, expiryDate, notes } = req.body;

  // Verify vehicle ownership
  const vehicle = await Vehicle.findOne({ _id: vehicleId, userId: req.user._id });
  if (!vehicle) {
    // Delete the uploaded file if vehicle doesn't exist/belong to user
    fs.unlinkSync(req.file.path);
    return next(createError(404, "Vehicle not found."));
  }

  const doc = await VehicleDocument.create({
    vehicleId,
    userId: req.user._id,
    type,
    fileName: req.file.originalname,
    fileType: req.file.mimetype,
    storagePath: req.file.path,
    fileSize: req.file.size,
    issueDate: issueDate || "",
    expiryDate: expiryDate || "",
    notes: notes || "",
  });

  sendSuccess(res, doc, 201);
};

/**
 * Get a single document.
 */
const getDocument = async (req, res, next) => {
  const doc = await VehicleDocument.findOne({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!doc) return next(createError(404, "Document not found."));
  sendSuccess(res, doc);
};

/**
 * Update document metadata and optionally replace the file (renewal).
 */
const updateDocument = async (req, res, next) => {
  let doc = await VehicleDocument.findOne({ _id: req.params.id, userId: req.user._id });
  
  if (!doc) return next(createError(404, "Document not found."));

  // If a new file is uploaded, delete the old one and update file-related fields
  if (req.file) {
    if (fs.existsSync(doc.storagePath)) {
      fs.unlinkSync(doc.storagePath);
    }
    req.body.fileName = req.file.originalname;
    req.body.fileType = req.file.mimetype;
    req.body.storagePath = req.file.path;
    req.body.fileSize = req.file.size;
  }

  doc = await VehicleDocument.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    req.body,
    { new: true, runValidators: true }
  );

  sendSuccess(res, doc);
};

/**
 * Delete a document and its physical file.
 */
const deleteDocument = async (req, res, next) => {
  const doc = await VehicleDocument.findOne({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!doc) return next(createError(404, "Document not found."));

  if (fs.existsSync(doc.storagePath)) {
    fs.unlinkSync(doc.storagePath);
  }

  await doc.deleteOne();
  sendSuccess(res, { message: "Document deleted." });
};

/**
 * Download or view a document file.
 */
const downloadDocument = async (req, res, next) => {
  const doc = await VehicleDocument.findOne({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!doc) return next(createError(404, "Document not found."));

  if (!fs.existsSync(doc.storagePath)) {
    return next(createError(404, "Physical file not found on server."));
  }

  // If ?inline=true is passed, we serve it for viewing instead of downloading
  if (req.query.inline === "true") {
    return res.sendFile(path.resolve(doc.storagePath));
  }

  res.download(doc.storagePath, doc.fileName);
};

module.exports = {
  getDocuments,
  uploadDocument,
  getDocument,
  updateDocument,
  deleteDocument,
  downloadDocument,
};
