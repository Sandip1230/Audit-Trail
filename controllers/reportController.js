const asyncHandler = require("../middleware/asyncHandler");
const reportQueries = require("../queries/reportQueries");

async function getSummary(req, res) {
  const summary = await reportQueries.getSummary();
  res.json(summary);
}

module.exports = { getSummary: asyncHandler(getSummary) };
