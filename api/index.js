// Vercel entry point: runs the Express API under /api.
// The routes themselves have no /api prefix, so it is removed here.
const app = require("../backend/src/app.js");

module.exports = (req, res) => {
  req.url = req.url.replace(/^\/api(?=\/|\?|$)/, "") || "/";
  return app(req, res);
};
