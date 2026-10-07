const ShipmentReadModel = require("../models/ShipmentReadModel");
const Event = require("../models/Event");

async function getStatusBreakdown() {
  const rows = await ShipmentReadModel.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]);
  const breakdown = { created: 0, on_ship: 0, arrived: 0 };
  rows.forEach((row) => {
    breakdown[row._id] = row.count;
  });
  return breakdown;
}

// $dateToString defaults to UTC, which buckets events under the wrong
// calendar day for users well ahead of UTC (e.g. 1am IST is still the
// previous day in UTC) — bucket in the team's actual timezone instead.
async function getVolumeByDay(days = 14) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const rows = await Event.aggregate([
    { $match: { eventType: "CONTAINER_CREATED", timestamp: { $gte: since } } },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m-%d", date: "$timestamp", timezone: "Asia/Kolkata" } },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);
  return rows.map((row) => ({ date: row._id, count: row.count }));
}

async function getTemperatureTrend(limit = 50) {
  const events = await Event.find({ eventType: "TEMPERATURE_SPIKE" }).sort({ timestamp: -1 }).limit(limit).lean();
  return events
    .map((event) => ({ aggregateId: event.aggregateId, temperature: event.payload.temperature, timestamp: event.timestamp }))
    .reverse();
}

async function getSummary() {
  const [statusBreakdown, volumeByDay, temperatureTrend] = await Promise.all([
    getStatusBreakdown(),
    getVolumeByDay(),
    getTemperatureTrend(),
  ]);
  return { statusBreakdown, volumeByDay, temperatureTrend };
}

module.exports = { getStatusBreakdown, getVolumeByDay, getTemperatureTrend, getSummary };
