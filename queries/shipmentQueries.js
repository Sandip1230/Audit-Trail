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

module.exports = { getShipmentState, getShipmentEvents, listShipmentIds };