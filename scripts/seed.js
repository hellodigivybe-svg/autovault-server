require("dotenv").config();
const mongoose = require("mongoose");
const User = require("../models/User");

const seed = async () => {
  console.log("🌱 Connecting to MongoDB...");
  await mongoose.connect(process.env.MONGO_URI);

  const email = "admin@vault.app";
  const password = "admin123";
  const fullName = "Vault Admin";

  const existing = await User.findOne({ email });
  if (existing) {
    console.log(`✅ Admin already exists: ${email}`);
    await mongoose.disconnect();
    return;
  }

  await User.create({ email, password, fullName, role: "admin" });
  console.log(`✅ Admin seeded: ${email} / ${password}`);
  await mongoose.disconnect();
  console.log("🔌 Disconnected.");
};

seed().catch((err) => {
  console.error("❌ Seed failed:", err.message);
  process.exit(1);
});
