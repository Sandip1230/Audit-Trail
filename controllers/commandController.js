const asyncHandler = require("../middleware/asyncHandler");
const shipmentCommands = require("../commands/shipmentCommands");

async function create(req, res) {
  const { aggregateId, ...payload } = req.body;
  if (!aggregateId) return res.status(400).json({ error: "aggregateId is required" });
  const event = await shipmentCommands.createShipment(aggregateId, payload);
  res.status(201).json(event);
}

async function move(req, res) {
  const event = await shipmentCommands.moveToShip(req.params.id, req.body);
  res.status(201).json(event);
}

async function temperatureSpike(req, res) {
  const event = await shipmentCommands.recordTemperatureSpike(req.params.id, req.body);
  res.status(201).json(event);
}

async function arrive(req, res) {
  const event = await shipmentCommands.markArrived(req.params.id, req.body);
  res.status(201).json(event);
}

async function location(req, res) {
  const event = await shipmentCommands.updateLocation(req.params.id, req.body);
  res.status(201).json(event);
}

async function inspect(req, res) {
  const event = await shipmentCommands.recordInspection(req.params.id, req.body);
  res.status(201).json(event);
}

module.exports = {
  create: asyncHandler(create),
  move: asyncHandler(move),
  temperatureSpike: asyncHandler(temperatureSpike),
  arrive: asyncHandler(arrive),
  location: asyncHandler(location),
  inspect: asyncHandler(inspect),
};
