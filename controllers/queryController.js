const asyncHandler = require("../middleware/asyncHandler");
const shipmentQueries = require("../queries/shipmentQueries");
const { rebuildProjection } = require("../services/projectionEngine");

async function getState(req, res) {
  const state = await shipmentQueries.getShipmentState(req.params.id);
  if (!state) return res.status(404).json({ error: "Shipment not found" });
  res.json(state);
}

async function getEvents(req, res) {
  const events = await shipmentQueries.getShipmentEvents(req.params.id);
  if (events.length === 0) return res.status(404).json({ error: "Shipment not found" });
  res.json(events);
}

async function listIds(req, res) {
  const ids = await shipmentQueries.listShipmentIds();
  res.json(ids);
}

async function listByActor(req, res) {
  const actor = req.params.actor.trim();
  if (!actor) return res.status(400).json({ error: "actor is required" });
  const shipments = await shipmentQueries.listShipmentsByActor(actor);
  res.json(shipments);
}

async function listFleet(req, res) {
  const shipments = await shipmentQueries.listFleet();
  res.json(shipments);
}

async function rebuild(req, res) {
  const state = await rebuildProjection(req.params.id);
  if (!state) return res.status(404).json({ error: "Shipment not found" });
  res.json(state);
}

module.exports = {
  getState: asyncHandler(getState),
  getEvents: asyncHandler(getEvents),
  listIds: asyncHandler(listIds),
  listByActor: asyncHandler(listByActor),
  listFleet: asyncHandler(listFleet),
  rebuild: asyncHandler(rebuild),
};
