// backend/src/middleware/upload.js
//
// multer memoryStorage upload — CSV files are buffered in memory, parsed and
// discarded within the same request. No file is ever written to disk, matching
// both the no-DB constraint and Vercel's ephemeral serverless filesystem.

const multer = require("multer");

const MAX_UPLOAD_BYTES = Number(process.env.MAX_UPLOAD_BYTES) || 10 * 1024 * 1024; // 10 MB default

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES },
  fileFilter: (req, file, cb) => {
    const isCsv =
      file.mimetype === "text/csv" ||
      file.mimetype === "application/csv" ||
      file.originalname.toLowerCase().endsWith(".csv");
    if (isCsv) return cb(null, true);
    cb(new Error("Only .csv files are accepted"));
  },
});

// Single file field named "file".
const uploadSingle = upload.single("file");

module.exports = { uploadSingle, MAX_UPLOAD_BYTES };
