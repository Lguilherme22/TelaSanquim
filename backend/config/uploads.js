const fs = require("fs");
const path = require("path");
const multer = require("multer");

const uploadDir = path.join(__dirname, "..", "storage", "uploads");
fs.mkdirSync(uploadDir, { recursive: true });

const upload = multer({
  dest: uploadDir,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter(req, file, done) {
    done(null, ["application/pdf", "image/jpeg", "image/png"].includes(file.mimetype));
  }
});

module.exports = { upload, uploadDir };
