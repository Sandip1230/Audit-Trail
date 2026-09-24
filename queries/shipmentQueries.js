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

module.exports = { getShipmentState, getShipmentEvents, listShipmentIds, listShipmentsByActor };