const asyncHandler = require("../middleware/asyncHandler");
const alertQueries = require("../queries/alertQueries");

async function listAlerts(req, res) {
  const alerts = await alertQueries.listAlerts();
  res.json(alerts);
}

module.exports = { listAlerts: asyncHandler(listAlerts) };
