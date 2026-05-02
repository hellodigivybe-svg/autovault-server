const express = require("express");
const router = express.Router();

const { getDashboardData } = require("../controllers/dashboard.controller");
const { protect } = require("../middlewares/auth");

router.get("/", protect, getDashboardData);

module.exports = router;
