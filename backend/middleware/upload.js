const multer = require("multer");
const path = require("path");
const fs = require("fs");

const UPLOADS_DIR = path.join(__dirname, "..", "uploads");
const AVATARS_DIR = path.join(UPLOADS_DIR, "avatars");
fs.mkdirSync(UPLOADS_DIR, { recursive: true });
fs.mkdirSync(AVATARS_DIR, { recursive: true });

const paperStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    const safeName = file.originalname.replace(/[^\w.\-()\s]/g, "_");
    cb(null, `${Date.now()}-${safeName}`);
  },
});

const paperUpload = multer({
  storage: paperStorage,
  limits: {
    fileSize: 20 * 1024 * 1024,
  },
  fileFilter: (req, file, cb) => {
    if (file.fieldname === "approvalSheet") {
      const allowed = [
        "application/pdf",
        "image/jpeg",
        "image/png",
        "image/webp",
      ];
      if (!allowed.includes(file.mimetype)) {
        return cb(
          new Error("Approval sheet must be a PDF, JPG, PNG, or WEBP file.")
        );
      }
      return cb(null, true);
    }

    if (file.mimetype !== "application/pdf") {
      return cb(new Error("Research paper must be a PDF file."));
    }
    return cb(null, true);
  },
});

const uploadPaperFields = paperUpload.fields([
  { name: "file", maxCount: 1 },
  { name: "approvalSheet", maxCount: 1 },
]);

const avatarStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    fs.mkdirSync(AVATARS_DIR, { recursive: true });
    cb(null, AVATARS_DIR);
  },
  filename: (req, file, cb) => {
    cb(
      null,
      `${req.user.id}-${Date.now()}${path.extname(file.originalname)}`
    );
  },
});

const avatarUpload = multer({
  storage: avatarStorage,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.mimetype)) {
      return cb(new Error("Only JPG, PNG, or WEBP images are allowed."));
    }
    return cb(null, true);
  },
});

const removeUploadedFile = (file) => {
  if (file?.path) {
    fs.unlink(file.path, (error) => {
      if (error && error.code !== "ENOENT") {
        console.error("Uploaded file cleanup failed:", error.message);
      }
    });
  }
};

const cleanupFiles = (filesObj) => {
  if (!filesObj) return;
  Object.values(filesObj).forEach((arr) => {
    if (Array.isArray(arr)) {
      arr.forEach(removeUploadedFile);
    }
  });
};

const unlinkPublicUpload = (publicPath) => {
  if (publicPath && publicPath.startsWith("/uploads/")) {
    const full = path.join(__dirname, "..", publicPath.replace(/^\//, ""));
    fs.unlink(full, (err) => {
      if (err && err.code !== "ENOENT") {
        console.error("File cleanup skipped:", err.message);
      }
    });
  }
};

module.exports = {
  paperUpload,
  uploadPaperFields,
  avatarUpload,
  removeUploadedFile,
  cleanupFiles,
  unlinkPublicUpload,
};
