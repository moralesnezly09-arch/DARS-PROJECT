const test = require("node:test");
const assert = require("node:assert/strict");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { createAdminAccount } = require("../services/adminService");

test("TC-ADM-01: createAdminAccount requires all four admin env vars", async (t) => {
  const snapshot = { ...process.env };
  t.after(() => {
    process.env = snapshot;
  });
  delete process.env.ADMIN_PASSWORD;

  await assert.rejects(() => createAdminAccount(), /must be configured/);
});

test("TC-ADM-02: createAdminAccount rejects when configured identity belongs to non-admin", async (t) => {
  const snapshot = { ...process.env };
  const originalFindOne = User.findOne;
  t.after(() => {
    process.env = snapshot;
    User.findOne = originalFindOne;
  });

  process.env.ADMIN_STUDENT_ID = "DARS-ADMIN";
  process.env.ADMIN_NAME = "DARS Administrator";
  process.env.ADMIN_EMAIL = "admin@cics.edu";
  process.env.ADMIN_PASSWORD = "Password123!";

  User.findOne = async () => ({ role: "student", email: "admin@cics.edu" });
  await assert.rejects(() => createAdminAccount(), /non-admin account/);
});

test("TC-ADM-03: createAdminAccount returns existing admin idempotently or creates hashed admin", async (t) => {
  const snapshot = { ...process.env };
  const originalFindOne = User.findOne;
  const originalCreate = User.create;
  t.after(() => {
    process.env = snapshot;
    User.findOne = originalFindOne;
    User.create = originalCreate;
  });

  process.env.ADMIN_STUDENT_ID = "DARS-ADMIN";
  process.env.ADMIN_NAME = "DARS Administrator";
  process.env.ADMIN_EMAIL = "ADMIN@CICS.EDU ";
  process.env.ADMIN_PASSWORD = "Password123!";

  const existing = { _id: "adm1", role: "admin", email: "admin@cics.edu" };
  User.findOne = async () => existing;
  assert.equal(await createAdminAccount(), existing);

  User.findOne = async () => null;
  let createdPayload = null;
  User.create = async (payload) => {
    createdPayload = payload;
    return { _id: "adm2", ...payload };
  };

  const created = await createAdminAccount();
  assert.equal(created.role, "admin");
  assert.equal(created.email, "admin@cics.edu");
  assert.equal(await bcrypt.compare("Password123!", createdPayload.password), true);
});
