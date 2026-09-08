// backend/src/middleware/errorHandler.js
//
// Uniform JSON error shape. All thrown errors (400 validation, multer upload
// rejection, 500 internal) converge here so the client always gets:
//   { ok: false, error: "...", errors: [] }

function errorHandler(err, req, res, next) {
  // multer-specific
  if (err && err.name === "MulterError") {
    return res.status(400).json({
      ok: false,
      error: err.code === "LIMIT_FILE_SIZE" ? "File too large (max 10MB)" : err.message,
      errors: [],
    });
  }

  const status = err && err.status ? err.status : 500;
  const message = err && err.message ? err.message : "Internal server error";

  return res.status(status).json({
    ok: false,
    error: message,
    errors: err && err.missingColumns ? err.missingColumns.map((c) => `Missing required column: ${c}`) : [],
  });
}

module.exports = errorHandler;
