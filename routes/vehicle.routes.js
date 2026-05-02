const express = require("express");
const { body } = require("express-validator");
const router = express.Router();

const {
  getVehicles,
  getVehicle,
  createVehicle,
  updateVehicle,
  deleteVehicle,
} = require("../controllers/vehicle.controller");
const { protect } = require("../middlewares/auth");
const validate = require("../middlewares/validate");

// ── Validation ───────────────────────────────────────────────────────────
const vehicleValidation = [
  body("name").trim().notEmpty().withMessage("Vehicle name is required."),
  body("number").trim().notEmpty().withMessage("Vehicle number is required."),
  body("type")
    .isIn(["Bike", "Car", "Truck"])
    .withMessage("Invalid vehicle type."),
];

// All routes are protected
router.use(protect);

router.route("/")
  .get(getVehicles)
  .post(vehicleValidation, validate, createVehicle);

router.route("/:id")
  .get(getVehicle)
  .patch(updateVehicle)
  .delete(deleteVehicle);

module.exports = router;
