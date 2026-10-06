const ShipmentReadModel = require("../models/ShipmentReadModel");

// Alerts are computed on read, not stored — they're a view over the same
// read-model data everything else uses, not a new kind of event. Nothing
// here writes anything.
const TEMPERATURE_THRESHOLD_C = 8;
const STALE_HOURS = 24;

function evaluateAlerts(shipment, now = Date.now()) {
  const alerts = [];

  if (shipment.lastTemperature != null && shipment.lastTemperature > TEMPERATURE_THRESHOLD_C) {
    alerts.push({
      type: "TEMPERATURE_OUT_OF_RANGE",
      severity: "high",
      message: `Last recorded temperature ${shipment.lastTemperature}°C exceeds the ${TEMPERATURE_THRESHOLD_C}°C threshold`,
    });
  }

  if (shipment.status !== "arrived" && shipment.updatedAt) {
    const hoursSinceUpdate = (now - new Date(shipment.updatedAt).getTime()) / 36e5;
    if (hoursSinceUpdate > STALE_HOURS) {
      alerts.push({
        type: "SHIPMENT_STALLED",
        severity: "medium",
        message: `No activity recorded in ${Math.floor(hoursSinceUpdate)}h while shipment is still "${shipment.status}"`,
      });
    }
  }

  return alerts;
}

async function listAlerts() {
  const shipments = await ShipmentReadModel.find().select("-_id -__v").lean();
  const now = Date.now();
  return shipments
    .map((s) => ({
      aggregateId: s.aggregateId,
      status: s.status,
      alerts: evaluateAlerts(s, now),
    }))
    .filter((s) => s.alerts.length > 0);
}

module.exports = { listAlerts, evaluateAlerts, TEMPERATURE_THRESHOLD_C, STALE_HOURS };
