const bcrypt = require("bcryptjs");
const User = require("../models/User");

async function createAdminAccount() {
  const { ADMIN_STUDENT_ID, ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_STUDENT_ID || !ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error("ADMIN_STUDENT_ID, ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD must be configured.");
  }

  const email = ADMIN_EMAIL.trim().toLowerCase();
  const existingAdmin = await User.findOne({
    $or: [{ email }, { studentId: ADMIN_STUDENT_ID.trim() }],
  });

  if (existingAdmin) {
    if (existingAdmin.role !== "admin") {
      throw new Error("Configured admin email or student ID belongs to a non-admin account.");
    }
    return existingAdmin;
  }

  return User.create({
    studentId: ADMIN_STUDENT_ID.trim(),
    name: ADMIN_NAME.trim(),
    email,
    password: await bcrypt.hash(ADMIN_PASSWORD, 10),
    role: "admin",
  });
}

module.exports = { createAdminAccount };
