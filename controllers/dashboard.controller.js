const Vehicle = require("../models/Vehicle");
const VehicleDocument = require("../models/VehicleDocument");
const { sendSuccess } = require("../utils/helpers");

/**
 * Get comprehensive dashboard data for a user.
 */
const getDashboardData = async (req, res) => {
  const userId = req.user._id;

  const [vehicles, documents] = await Promise.all([
    Vehicle.find({ userId }).sort("-createdAt"),
    VehicleDocument.find({ userId }).sort("-uploadedAt"),
  ]);

  // Calculate statistics
  const now = new Date();
  const thirtyDaysFromNow = new Date();
  thirtyDaysFromNow.setDate(now.getDate() + 30);

  const stats = {
    totalVehicles: vehicles.length,
    totalDocuments: documents.length,
    expired: 0,
    expiring: 0,
    valid: 0,
    unknown: 0,
  };

  const upcoming = [];

  documents.forEach((doc) => {
    if (!doc.expiryDate) {
      stats.unknown++;
      return;
    }

    const expiry = new Date(doc.expiryDate);
    if (expiry < now) {
      stats.expired++;
    } else if (expiry <= thirtyDaysFromNow) {
      stats.expiring++;
      upcoming.push(doc);
    } else {
      stats.valid++;
    }
  });

  // Sort upcoming by soonest expiry
  upcoming.sort((a, b) => new Date(a.expiryDate) - new Date(b.expiryDate));

  sendSuccess(res, {
    stats,
    upcoming,
    vehicles,
    documents,
  });
};

module.exports = { getDashboardData };
