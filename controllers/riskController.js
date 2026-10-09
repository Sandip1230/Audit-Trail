const asyncHandler = require("../middleware/asyncHandler");
const riskQueries = require("../queries/riskQueries");

async function listRisk(req, res) {
  const risk = await riskQueries.listRisk();
  res.json(risk);
}

module.exports = { listRisk: asyncHandler(listRisk) };
