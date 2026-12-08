const test = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const {
  protect,
  adminOnly,
  reviewerOrAdmin,
  facultyOrAdmin,
} = require("../middleware/auth");

function createRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

test("TC-AUTH-01: protect rejects missing or malformed Authorization header with 401", () => {
  const req = { headers: {} };
  const res = createRes();
  let nextCalled = false;
  protect(req, res, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 401);
});

test("TC-AUTH-02: protect rejects invalid JWT with 401 and allows valid JWT", () => {
  process.env.JWT_SECRET = "test-secret-key";

  const badReq = { headers: { authorization: "Bearer invalid.token.value" } };
  const badRes = createRes();
  protect(badReq, badRes, () => {});
  assert.equal(badRes.statusCode, 401);

  const token = jwt.sign({ id: "u1", role: "student" }, process.env.JWT_SECRET);
  const goodReq = { headers: { authorization: `Bearer ${token}` } };
  const goodRes = createRes();
  let nextCalled = false;
  protect(goodReq, goodRes, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, true);
  assert.equal(goodReq.user.id, "u1");
  assert.equal(goodReq.user.role, "student");
});

test("TC-AUTH-03: adminOnly permits admin and blocks non-admin with 403", () => {
  const deniedRes = createRes();
  adminOnly({ user: { role: "student" } }, deniedRes, () => {});
  assert.equal(deniedRes.statusCode, 403);

  let ok = false;
  adminOnly({ user: { role: "admin" } }, createRes(), () => {
    ok = true;
  });
  assert.equal(ok, true);
});

test("TC-AUTH-04: facultyOrAdmin allows faculty/admin and denies student", () => {
  const denied = createRes();
  facultyOrAdmin({ user: { role: "student" } }, denied, () => {});
  assert.equal(denied.statusCode, 403);

  let facultyOk = false;
  facultyOrAdmin({ user: { role: "faculty" } }, createRes(), () => {
    facultyOk = true;
  });
  assert.equal(facultyOk, true);
});

test("TC-AUTH-05: reviewerOrAdmin enforces faculty reviewer authorization and admin bypass", async (t) => {
  let adminOk = false;
  await reviewerOrAdmin({ user: { role: "admin" } }, createRes(), () => {
    adminOk = true;
  });
  assert.equal(adminOk, true);

  const studentRes = createRes();
  await reviewerOrAdmin({ user: { role: "student" } }, studentRes, () => {});
  assert.equal(studentRes.statusCode, 403);

  const originalFindById = User.findById;
  t.after(() => {
    User.findById = originalFindById;
  });

  User.findById = () => ({
    select: async () => ({ role: "faculty", isAuthorizedReviewer: true }),
  });
  let authorizedOk = false;
  await reviewerOrAdmin({ user: { id: "f1", role: "faculty" } }, createRes(), () => {
    authorizedOk = true;
  });
  assert.equal(authorizedOk, true);

  User.findById = () => ({
    select: async () => ({ role: "faculty", isAuthorizedReviewer: false }),
  });
  const unauthRes = createRes();
  await reviewerOrAdmin({ user: { id: "f2", role: "faculty" } }, unauthRes, () => {});
  assert.equal(unauthRes.statusCode, 403);

  User.findById = () => ({
    select: async () => {
      throw new Error("DB error");
    },
  });
  const errRes = createRes();
  await reviewerOrAdmin({ user: { id: "f3", role: "faculty" } }, errRes, () => {});
  assert.equal(errRes.statusCode, 500);
});
