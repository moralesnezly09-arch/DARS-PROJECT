const test = require("node:test");
const assert = require("node:assert/strict");
const {
  CICS_PROGRAMS,
  normalizeProgram,
  isCicsProgram,
} = require("../constants/academic");

test("TC-ACD-01: CICS_PROGRAMS is frozen to BSIT and BSIS", () => {
  assert.deepEqual(CICS_PROGRAMS, ["BSIT", "BSIS"]);
  assert.equal(Object.isFrozen(CICS_PROGRAMS), true);
});

test("TC-ACD-02: normalizeProgram trims and uppercases valid and empty inputs", () => {
  assert.equal(normalizeProgram(" bsit "), "BSIT");
  assert.equal(normalizeProgram("bsis"), "BSIS");
  assert.equal(normalizeProgram(null), "");
});

test("TC-ACD-03: isCicsProgram accepts BSIT/BSIS case-insensitively and rejects others", () => {
  assert.equal(isCicsProgram("bsit"), true);
  assert.equal(isCicsProgram(" BSIS "), true);
  assert.equal(isCicsProgram("BSCS"), false);
  assert.equal(isCicsProgram(""), false);
});
