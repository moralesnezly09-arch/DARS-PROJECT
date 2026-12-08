const test = require("node:test");
const assert = require("node:assert/strict");
const AuditLog = require("../models/AuditLog");
const User = require("../models/User");
const { recordAudit } = require("../utils/auditLogger");

test("TC-AUD-01: recordAudit skips creation when action or category is missing", async () => {
  const res1 = await recordAudit({ category: "security" });
  const res2 = await recordAudit({ action: "LOGIN" });
  assert.equal(res1, null);
  assert.equal(res2, null);
});

test("TC-AUD-02: recordAudit captures forwarded IP, normalized action, and explicit actor", async (t) => {
  let captured = null;
  const originalCreate = AuditLog.create;
  t.after(() => {
    AuditLog.create = originalCreate;
  });
  AuditLog.create = async (payload) => {
    captured = payload;
    return { _id: "log1", ...payload };
  };

  const entry = await recordAudit({
    req: {
      headers: {
        "x-forwarded-for": "203.0.113.10, 10.0.0.1",
        "user-agent": "DARS-Mobile/1.0",
      },
    },
    actor: { _id: "u1", name: "Nezly Morales", email: "nezly@cics.edu", role: "admin" },
    action: "  paper_approved ",
    category: "paper",
    severity: "unknown-level",
    targetType: "Paper",
    targetId: 12345,
    targetLabel: "Smart DARS Archive",
    details: "Approved final manuscript.",
  });

  assert.equal(entry._id, "log1");
  assert.equal(captured.action, "PAPER_APPROVED");
  assert.equal(captured.severity, "info");
  assert.equal(captured.ipAddress, "203.0.113.10");
  assert.equal(captured.actorName, "Nezly Morales");
  assert.equal(captured.targetId, "12345");
});

test("TC-AUD-03: recordAudit resolves actor from User DB or falls back cleanly", async (t) => {
  const originalCreate = AuditLog.create;
  const originalFindById = User.findById;
  t.after(() => {
    AuditLog.create = originalCreate;
    User.findById = originalFindById;
  });

  let captured = null;
  AuditLog.create = async (payload) => {
    captured = payload;
    return payload;
  };

  User.findById = () => ({
    select: async () => ({ _id: "u2", name: "Nicole Joven", email: "nicole@cics.edu", role: "faculty" }),
  });

  await recordAudit({
    req: { user: { id: "u2", role: "faculty" }, socket: { remoteAddress: "::ffff:127.0.0.1" } },
    action: "REVIEW_SUBMITTED",
    category: "paper",
    severity: "warning",
  });
  assert.equal(captured.actorName, "Nicole Joven");
  assert.equal(captured.ipAddress, "127.0.0.1");

  User.findById = () => ({
    select: async () => {
      throw new Error("Transient DB error");
    },
  });
  await recordAudit({
    req: { user: { id: "u3", role: "admin" } },
    action: "FALLBACK_CHECK",
    category: "security",
  });
  assert.equal(captured.actorName, "ADMIN User");

  await recordAudit({ action: "GUEST_PING", category: "security" });
  assert.equal(captured.actorRole, "guest");
});

test("TC-AUD-04: recordAudit catches persistence errors without throwing", async (t) => {
  const originalCreate = AuditLog.create;
  t.after(() => {
    AuditLog.create = originalCreate;
  });
  AuditLog.create = async () => {
    throw new Error("Insert rejected");
  };

  const result = await recordAudit({
    actor: { name: "System" },
    action: "FAIL_SAFE",
    category: "settings",
  });
  assert.equal(result, null);
});
