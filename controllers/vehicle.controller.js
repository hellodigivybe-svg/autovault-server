const Vehicle = require("../models/Vehicle");
const VehicleDocument = require("../models/VehicleDocument");
const { createError } = require("../middlewares/errorHandler");
const { sendSuccess } = require("../utils/helpers");
const fs = require("fs");

/**
 * List vehicles for the authenticated user.
 */
const getVehicles = async (req, res) => {
  const { search, type, page = 1, limit = 20 } = req.query;
  const skip = (page - 1) * limit;

  const query = { userId: req.user._id };

  if (search) {
    query.$or = [
      { name: { $regex: search, $options: "i" } },
      { number: { $regex: search, $options: "i" } },
      { ownerName: { $regex: search, $options: "i" } },
    ];
  }

  if (type) query.type = type;

  const [data, total] = await Promise.all([
    Vehicle.find(query).sort("-createdAt").skip(skip).limit(parseInt(limit, 10)),
    Vehicle.countDocuments(query),
  ]);

  sendSuccess(res, {
    data,
    pagination: {
      page: parseInt(page, 10),
      limit: parseInt(limit, 10),
      total,
      pages: Math.ceil(total / limit),
    },
  });
};

/**
 * Get a single vehicle.
 */
const getVehicle = async (req, res, next) => {
  const vehicle = await Vehicle.findOne({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!vehicle) return next(createError(404, "Vehicle not found."));
  sendSuccess(res, vehicle);
};

/**
 * Create a new vehicle.
 */
const createVehicle = async (req, res) => {
  const vehicle = await Vehicle.create({
    ...req.body,
    userId: req.user._id,
  });
  sendSuccess(res, vehicle, 201);
};

/**
 * Update a vehicle.
 */
const updateVehicle = async (req, res, next) => {
  const vehicle = await Vehicle.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    req.body,
    { new: true, runValidators: true }
  );

  if (!vehicle) return next(createError(404, "Vehicle not found."));
  sendSuccess(res, vehicle);
};

/**
 * Delete a vehicle and all its associated documents.
 */
const deleteVehicle = async (req, res, next) => {
  const vehicle = await Vehicle.findOne({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!vehicle) return next(createError(404, "Vehicle not found."));

  // Find all documents for this vehicle to delete physical files
  const docs = await VehicleDocument.find({ vehicleId: vehicle._id });
  docs.forEach((doc) => {
    if (fs.existsSync(doc.storagePath)) {
      fs.unlinkSync(doc.storagePath);
    }
  });

  await VehicleDocument.deleteMany({ vehicleId: vehicle._id });
  await vehicle.deleteOne();

  sendSuccess(res, { message: "Vehicle and associated documents deleted." });
};

module.exports = {
  getVehicles,
  getVehicle,
  createVehicle,
  updateVehicle,
  deleteVehicle,
};
