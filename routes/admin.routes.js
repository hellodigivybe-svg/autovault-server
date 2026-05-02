const express = require("express");
const { body } = require("express-validator");
const router = express.Router();

const {
  getStats,
  getUsers,
  setRole,
  setActive,
  deleteUser,
  getUserVehicles,
  getUserDocuments,
} = require("../controllers/admin.controller");
const { protect, restrictTo } = require("../middlewares/auth");
const validate = require("../middlewares/validate");

// All admin routes require admin role
router.use(protect);
router.use(restrictTo("admin"));

router.get("/stats", getStats);
router.get("/users", getUsers);

router.patch(
  "/users/:id/role",
  body("role").isIn(["admin", "user"]).withMessage("Invalid role."),
  validate,
  setRole
);

router.patch(
  "/users/:id/active",
  body("isActive").isBoolean().withMessage("isActive must be a boolean."),
  validate,
  setActive
);

router.delete("/users/:id", deleteUser);

router.get("/users/:id/vehicles", getUserVehicles);
router.get("/users/:id/documents", getUserDocuments);

module.exports = router;
