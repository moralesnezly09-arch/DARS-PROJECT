const test = require("node:test");
const assert = require("node:assert/strict");
const {
  findRelatedStudies,
  detectDuplicatePaper,
  normalizeText,
} = require("../services/similarityService");

test("TC-SIM-01: normalizeText strips punctuation, lowercases, and collapses whitespace", () => {
  assert.equal(
    normalizeText("  DARS: Digital   Archiving-System (CICS)! "),
    "dars digital archiving system cics"
  );
  assert.equal(normalizeText(null), "");
});

test("TC-SIM-02: findRelatedStudies returns empty array for missing target or empty candidates", () => {
  assert.deepEqual(findRelatedStudies(null, []), []);
  assert.deepEqual(findRelatedStudies({ title: "IoT Monitoring" }, []), []);
});

test("TC-SIM-03: findRelatedStudies excludes target paper and ranks matching study highest", () => {
  const target = {
    _id: "p1",
    title: "Blockchain Academic Credential Verification Portal",
    abstract: "Verifies diploma records using cryptographic hashes and smart contracts.",
    keywords: ["blockchain", "verification", "credentials"],
    course: "BSIT",
  };

  const candidates = [
    target,
    {
      _id: "p2",
      title: "Cryptographic Credential Verification using Blockchain",
      abstract: "Smart contracts verify university diplomas and academic transcripts securely.",
      keywords: ["blockchain", "credentials"],
      course: "BSIT",
    },
    {
      _id: "p3",
      title: "Poultry Feeding Automation using Solar Microcontrollers",
      abstract: "Automated agricultural feeding schedules for rural poultry farms.",
      keywords: ["agriculture", "solar", "microcontroller"],
      course: "BSIS",
    },
  ];

  const results = findRelatedStudies(target, candidates, 5);
  assert.ok(results.length >= 1);
  assert.equal(results[0]._id, "p2");
  assert.ok(results.every((r) => r._id !== "p1"));
  assert.ok(results[0].similarityScore >= 12);
  assert.ok(Array.isArray(results[0].matchedTopics));
});

test("TC-SIM-04: detectDuplicatePaper flags exact title match with 100% score", () => {
  const existing = [
    {
      _id: "507f1f77bcf86cd799439011",
      title: "GPS-Enabled Campus Shuttle Tracker",
      abstract: "Tracks campus shuttles in real time for CICS commuters.",
      author: "Santos, M.",
      year: 2025,
      course: "BSIT",
      status: "approved",
    },
  ];

  const result = detectDuplicatePaper(
    "  gps enabled campus shuttle tracker!! ",
    "Real-time shuttle locator.",
    existing
  );
  assert.equal(result.isDuplicate, true);
  assert.equal(result.similarityScore, 100);
  assert.equal(result.conflictPaper.title, "GPS-Enabled Campus Shuttle Tracker");
});

test("TC-SIM-05: detectDuplicatePaper skips excludeId when editing own paper", () => {
  const existing = [
    {
      _id: "507f1f77bcf86cd799439011",
      title: "GPS-Enabled Campus Shuttle Tracker",
      abstract: "Tracks campus shuttles in real time.",
      course: "BSIT",
      status: "approved",
    },
  ];

  const result = detectDuplicatePaper(
    "GPS-Enabled Campus Shuttle Tracker",
    "Tracks campus shuttles in real time.",
    existing,
    "507f1f77bcf86cd799439011"
  );
  assert.equal(result.isDuplicate, false);
  assert.equal(result.conflictPaper, null);
});

test("TC-SIM-06: detectDuplicatePaper allows distinct study and handles empty title", () => {
  const existing = [
    {
      _id: "507f1f77bcf86cd799439012",
      title: "Dental Clinic Patient Scheduling System",
      abstract: "Appointment queue and billing portal for local dental clinics.",
      course: "BSIS",
      status: "approved",
    },
  ];

  assert.deepEqual(detectDuplicatePaper("   ", "", existing), {
    isDuplicate: false,
    conflictPaper: null,
  });

  const distinct = detectDuplicatePaper(
    "Machine Learning Rainfall Forecasting for Zamboanga",
    "Uses historical weather time-series models to forecast monsoon precipitation.",
    existing
  );
  assert.equal(distinct.isDuplicate, false);
  assert.equal(distinct.similarityScore, 0);
});
