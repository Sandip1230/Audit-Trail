const shipmentCommands = require("../commands/shipmentCommands");

async function create(req, res) {
  try {
    const { aggregateId, ...payload } = req.body;
    if (!aggregateId) return res.status(400).json({ error: "aggregateId is required" });
    const event = await shipmentCommands.createShipment(aggregateId, payload);
    res.status(201).json(event);
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
}

async function move(req, res) {
  try {
    const event = await shipmentCommands.moveToShip(req.params.id, req.body);
    res.status(201).json(event);
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
}

async function temperatureSpike(req, res) {
  try {
    const event = await shipmentCommands.recordTemperatureSpike(req.params.id, req.body);
    res.status(201).json(event);
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
}

async function arrive(req, res) {
  try {
    const event = await shipmentCommands.markArrived(req.params.id, req.body);
    res.status(201).json(event);
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
}

module.exports = { create, move, temperatureSpike, arrive };