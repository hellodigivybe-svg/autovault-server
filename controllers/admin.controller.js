const User = require("../models/User");
const Vehicle = require("../models/Vehicle");
const VehicleDocument = require("../models/VehicleDocument");
const { createError } = require("../middlewares/errorHandler");
const { sendSuccess } = require("../utils/helpers");
const fs = require("fs");

/**
 * Platform statistics overview.
 */
const getStats = async (req, res) => {
  const [totalUsers, totalAdmins, totalVehicles, totalDocuments] = await Promise.all([
    User.countDocuments({ role: "user" }),
    User.countDocuments({ role: "admin" }),
    Vehicle.countDocuments(),
    VehicleDocument.countDocuments(),
  ]);

  sendSuccess(res, {
    totalUsers,
    totalAdmins,
    totalVehicles,
    totalDocuments,
  });
};

/**
 * List all users with their vehicle and document counts.
 */
const getUsers = async (req, res) => {
  const { search, role, page = 1, limit = 50 } = req.query;
  const skip = (page - 1) * limit;

  const query = {};
  if (search) {
    query.$or = [
      { fullName: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
    ];
  }
  if (role) query.role = role;

  const users = await User.find(query)
    .sort("-createdAt")
    .skip(skip)
    .limit(parseInt(limit, 10));

  const total = await User.countDocuments(query);

  // Augment users with counts
  const data = await Promise.all(
    users.map(async (u) => {
      const [vCount, dCount] = await Promise.all([
        Vehicle.countDocuments({ userId: u._id }),
        VehicleDocument.countDocuments({ userId: u._id }),
      ]);
      return {
        ...u.toJSON(),
        vehicleCount: vCount,
        documentCount: dCount,
      };
    })
  );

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
 * Toggle user role.
 */
const setRole = async (req, res, next) => {
  const { role } = req.body;
  if (!["admin", "user"].includes(role)) {
    return next(createError(400, "Invalid role."));
  }

  const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true });
  if (!user) return next(createError(404, "User not found."));

  sendSuccess(res, user);
};

/**
 * Toggle user active status.
 */
const setActive = async (req, res, next) => {
  const { isActive } = req.body;
  const user = await User.findByIdAndUpdate(req.params.id, { isActive }, { new: true });
  if (!user) return next(createError(404, "User not found."));

  sendSuccess(res, user);
};

/**
 * Delete a user and ALL their data.
 */
const deleteUser = async (req, res, next) => {
  const user = await User.findById(req.params.id);
  if (!user) return next(createError(404, "User not found."));

  // Find all documents to delete physical files
  const docs = await VehicleDocument.find({ userId: user._id });
  docs.forEach((doc) => {
    if (fs.existsSync(doc.storagePath)) {
      fs.unlinkSync(doc.storagePath);
    }
  });

  await VehicleDocument.deleteMany({ userId: user._id });
  await Vehicle.deleteMany({ userId: user._id });
  await user.deleteOne();

  sendSuccess(res, { message: "User and all associated data deleted." });
};

/**
 * Get any user's vehicles (admin view).
 */
const getUserVehicles = async (req, res) => {
  const vehicles = await Vehicle.find({ userId: req.params.id }).sort("-createdAt");
  sendSuccess(res, vehicles);
};

/**
 * Get any user's documents (admin view).
 */
const getUserDocuments = async (req, res) => {
  const docs = await VehicleDocument.find({ userId: req.params.id }).sort("-uploadedAt");
  sendSuccess(res, docs);
};

module.exports = {
  getStats,
  getUsers,
  setRole,
  setActive,
  deleteUser,
  getUserVehicles,
  getUserDocuments,
};
