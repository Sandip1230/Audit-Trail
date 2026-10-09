const ShipmentReadModel = require("../models/ShipmentReadModel");
const { evaluateAlerts, TEMPERATURE_THRESHOLD_C } = require("./alertQueries");

// A transparent, rule-based score — not a model, not a prediction.
// Each factor is a fixed, explainable point value so a flagged shipment
// can always be traced back to exactly why it scored the way it did.
const RISK_WEIGHTS = {
  TEMPERATURE_OUT_OF_RANGE: 40,
  SHIPMENT_STALLED: 25,
  REPEATED_TEMPERATURE_SPIKES: 20,
  FAILED_INSPECTION: 35,
};
const REPEATED_SPIKE_COUNT = 2;
const HIGH_RISK_THRESHOLD = 50;
const MEDIUM_RISK_THRESHOLD = 25;

function levelForScore(score) {
  if (score >= HIGH_RISK_THRESHOLD) return "high";
  if (score >= MEDIUM_RISK_THRESHOLD) return "medium";
  if (score > 0) return "low";
  return "none";
}

function evaluateRisk(shipment, now = Date.now()) {
  const alerts = evaluateAlerts(shipment, now);
  const factors = [];
  let score = 0;

  const temperatureAlert = alerts.find((a) => a.type === "TEMPERATURE_OUT_OF_RANGE");
  if (temperatureAlert) {
    score += RISK_WEIGHTS.TEMPERATURE_OUT_OF_RANGE;
    factors.push({ type: "TEMPERATURE_OUT_OF_RANGE", detail: temperatureAlert.message });
  }

  const stalledAlert = alerts.find((a) => a.type === "SHIPMENT_STALLED");
  if (stalledAlert) {
    score += RISK_WEIGHTS.SHIPMENT_STALLED;
    factors.push({ type: "SHIPMENT_STALLED", detail: stalledAlert.message });
  }

  const spikeCount = (shipment.temperatureLog || []).filter((t) => t.temperature > TEMPERATURE_THRESHOLD_C).length;
  if (spikeCount >= REPEATED_SPIKE_COUNT) {
    score += RISK_WEIGHTS.REPEATED_TEMPERATURE_SPIKES;
    factors.push({
      type: "REPEATED_TEMPERATURE_SPIKES",
      detail: `${spikeCount} temperature readings have exceeded ${TEMPERATURE_THRESHOLD_C}°C`,
    });
  }

  const inspections = shipment.inspections || [];
  const lastInspection = inspections[inspections.length - 1];
  if (lastInspection && lastInspection.result === "fail") {
    score += RISK_WEIGHTS.FAILED_INSPECTION;
    factors.push({
      type: "FAILED_INSPECTION",
      detail: `Most recent inspection by ${lastInspection.by} was marked failed${lastInspection.notes ? `: ${lastInspection.notes}` : ""}`,
    });
  }

  score = Math.min(score, 100);
  return { score, level: levelForScore(score), factors };
}

async function listRisk() {
  const shipments = await ShipmentReadModel.find().select("-_id -__v").lean();
  const now = Date.now();
  return shipments
    .map((s) => ({ aggregateId: s.aggregateId, status: s.status, ...evaluateRisk(s, now) }))
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score);
}

module.exports = { evaluateRisk, listRisk, RISK_WEIGHTS, HIGH_RISK_THRESHOLD, MEDIUM_RISK_THRESHOLD, REPEATED_SPIKE_COUNT };
