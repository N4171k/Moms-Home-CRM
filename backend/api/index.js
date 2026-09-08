// backend/api/index.js
//
// Vercel Node serverless entry point. Exports the Express app as the handler.
// Also boots a local HTTP server when run directly (npm run dev / npm start),
// so the exact same code serves locally on :4000 and on Vercel.

const { createApp } = require("../src/app");

const app = createApp();

// Vercel Node serverless requires the default export to be the handler.
module.exports = app;
module.exports.default = app;

// Local dev bootstrap (only when executed directly, not when imported by Vercel).
if (require.main === module) {
  const PORT = process.env.PORT || 4000;
  app.listen(PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`[crm-ops-backend] listening on http://localhost:${PORT}`);
  });
}