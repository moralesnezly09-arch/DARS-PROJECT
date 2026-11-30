require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./models/User");

const ADMIN_NAME = "DARS Administrator";
const ADMIN_EMAIL = "youradmin@gmail.com";
const ADMIN_PASSWORD = "ChangeThisPassword123";

async function run() {
  await mongoose.connect(process.env.MONGO_URI);

  const existing = await User.findOne({ email: ADMIN_EMAIL });
  if (existing) {
    console.log("May account na gamit ang email na iyon. Walang binago.");
    process.exit(0);
  }

  const hashed = await bcrypt.hash(ADMIN_PASSWORD, 10);

  await User.create({
    name: ADMIN_NAME,
    email: ADMIN_EMAIL,
    password: hashed,
    role: "admin",
  });

  console.log("Admin account created. Pwede ka nang mag-login gamit ang email at password na iyon.");
  process.exit(0);
}

run().catch((err) => {
  console.error(err.message);
  process.exit(1);
});