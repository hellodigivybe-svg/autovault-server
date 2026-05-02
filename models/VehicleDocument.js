const mongoose = require("mongoose");
const path = require("path");

const vehicleDocumentSchema = new mongoose.Schema(
  {
    vehicleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vehicle",
      required: [true, "Vehicle ID is required"],
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User ID is required"],
      index: true,
    },
    type: {
      type: String,
      enum: {
        values: ["RC Book", "Insurance", "PUC", "FC"],
        message: "Document type must be RC Book, Insurance, PUC, or FC",
      },
      required: [true, "Document type is required"],
    },
    fileName: {
      type: String,
      required: [true, "File name is required"],
      trim: true,
    },
    fileType: {
      type: String,
      required: [true, "File MIME type is required"],
    },
    storagePath: {
      type: String,
      required: [true, "Storage path is required"],
    },
    fileSize: {
      type: Number, // bytes
      default: 0,
    },
    issueDate: {
      type: String, // YYYY-MM-DD
      default: "",
    },
    expiryDate: {
      type: String, // YYYY-MM-DD
      default: "",
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, "Notes cannot exceed 500 characters"],
      default: "",
    },
    uploadedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        ret.id = ret._id.toString();
        // Build a publicly accessible URL for the file
        ret.fileData = ret.storagePath
          ? `${process.env.SERVER_URL || "http://localhost:5000"}/uploads/${path.basename(ret.storagePath)}`
          : "";
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Compound index for fast per-vehicle queries
vehicleDocumentSchema.index({ vehicleId: 1, uploadedAt: -1 });
vehicleDocumentSchema.index({ userId: 1, expiryDate: 1 });

const VehicleDocument = mongoose.model("VehicleDocument", vehicleDocumentSchema);

module.exports = VehicleDocument;
