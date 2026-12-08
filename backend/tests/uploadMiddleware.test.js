const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const {
  paperUpload,
  avatarUpload,
  removeUploadedFile,
  cleanupFiles,
  unlinkPublicUpload,
} = require("../middleware/upload");

test("TC-UPL-01: paperUpload validates research PDFs and approval sheet mime types", () => {
  const filter = paperUpload.fileFilter;

  filter({}, { fieldname: "file", mimetype: "application/pdf" }, (err, ok) => {
    assert.equal(err, null);
    assert.equal(ok, true);
  });

  filter({}, { fieldname: "file", mimetype: "image/png" }, (err) => {
    assert.match(err.message, /PDF file/);
  });

  filter({}, { fieldname: "approvalSheet", mimetype: "image/jpeg" }, (err, ok) => {
    assert.equal(err, null);
    assert.equal(ok, true);
  });

  filter({}, { fieldname: "approvalSheet", mimetype: "text/plain" }, (err) => {
    assert.match(err.message, /Approval sheet/);
  });
});

test("TC-UPL-02: avatarUpload permits JPG/PNG/WEBP and rejects unsupported formats", () => {
  const filter = avatarUpload.fileFilter;

  filter({}, { mimetype: "image/webp" }, (err, ok) => {
    assert.equal(err, null);
    assert.equal(ok, true);
  });

  filter({}, { mimetype: "application/pdf" }, (err) => {
    assert.match(err.message, /Only JPG, PNG, or WEBP/);
  });
});

test("TC-UPL-03: cleanup helpers remove temp files safely and ignore non-upload paths", async () => {
  const tmpFile = path.join(os.tmpdir(), `dars-test-${Date.now()}.tmp`);
  fs.writeFileSync(tmpFile, "test");
  cleanupFiles({ file: [{ path: tmpFile }] });

  await new Promise((r) => setTimeout(r, 40));
  assert.equal(fs.existsSync(tmpFile), false);

  assert.doesNotThrow(() => {
    removeUploadedFile(null);
    cleanupFiles(null);
    unlinkPublicUpload("/api/papers/123/file");
  });
});
