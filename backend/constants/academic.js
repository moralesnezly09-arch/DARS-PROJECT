
const CICS_PROGRAMS = Object.freeze(["BSIT", "BSIS"]);

function normalizeProgram(value) {
  return String(value || "").trim().toUpperCase();
}

function isCicsProgram(value) {
  return CICS_PROGRAMS.includes(normalizeProgram(value));
}

module.exports = {
  CICS_PROGRAMS,
  normalizeProgram,
  isCicsProgram,
};