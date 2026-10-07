const eventStore = require("../services/eventStore");
const ShipmentReadModel = require("../models/ShipmentReadModel");
const { rebuildProjection } = require("../services/projectionEngine");

async function getShipmentState(aggregateId) {
  const projected = await ShipmentReadModel.findOne({ aggregateId }).select("-_id -__v").lean();
  if (projected) return projected;
  return rebuildProjection(aggregateId); // self-heals a missing/stale projection instead of erroring
}

async function getShipmentEvents(aggregateId) {
  return eventStore.getEvents(aggregateId);
}

async function listShipmentIds() {
  return eventStore.listAggregateIds();
}

// Shipments this actor has recorded at least one event on — a "my
// activity" view, not filtered by who currently owns/holds the shipment.
async function listShipmentsByActor(actor) {
  const ids = await eventStore.listAggregateIdsByActor(actor);
  if (ids.length === 0) return [];
  return ShipmentReadModel.find({ aggregateId: { $in: ids } })
    .select("aggregateId status origin destination -_id")
    .lean();
}

// Every shipment's current state, for a fleet-wide overview rather than
// one-at-a-time lookup. Same read-model data as getShipmentState, just
// unfiltered.
async function listFleet() {
  return ShipmentReadModel.find().select("-_id -__v").sort({ updatedAt: -1 }).lean();
}

module.exports = { getShipmentState, getShipmentEvents, listShipmentIds, listShipmentsByActor, listFleet };