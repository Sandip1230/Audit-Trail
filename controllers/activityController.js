const asyncHandler = require("../middleware/asyncHandler");
const activityQueries = require("../queries/activityQueries");

const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 200;

async function listActivity(req, res) {
  const requested = Number(req.query.limit);
  const limit = Number.isFinite(requested) && requested > 0 ? Math.min(requested, MAX_LIMIT) : DEFAULT_LIMIT;
  const events = await activityQueries.listRecentActivity(limit);
  res.json(events);
}

module.exports = { listActivity: asyncHandler(listActivity) };
