const mongoose = require("mongoose");

const vehicleSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User ID is required"],
      index: true,
    },
    name: {
      type: String,
      required: [true, "Vehicle name is required"],
      trim: true,
      maxlength: [100, "Vehicle name cannot exceed 100 characters"],
    },
    number: {
      type: String,
      required: [true, "Vehicle number is required"],
      trim: true,
      uppercase: true,
      maxlength: [20, "Vehicle number cannot exceed 20 characters"],
    },
    type: {
      type: String,
      enum: {
        values: ["Bike", "Car", "Truck"],
        message: "Vehicle type must be Bike, Car, or Truck",
      },
      required: [true, "Vehicle type is required"],
    },
    ownerName: {
      type: String,
      trim: true,
      maxlength: [100, "Owner name cannot exceed 100 characters"],
      default: "",
    },
    purchaseDate: {
      type: String, // stored as YYYY-MM-DD string for front-end compatibility
      default: "",
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Compound index for fast per-user queries
vehicleSchema.index({ userId: 1, createdAt: -1 });

// Virtual: document count (populated optionally)
vehicleSchema.virtual("documentCount", {
  ref: "VehicleDocument",
  localField: "_id",
  foreignField: "vehicleId",
  count: true,
});

const Vehicle = mongoose.model("Vehicle", vehicleSchema);

module.exports = Vehicle;
