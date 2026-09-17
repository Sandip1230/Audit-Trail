const eventStore = require("../services/eventStore");

async function createShipment(aggregateId, payload) {
  const existing = await eventStore.getLatestVersion(aggregateId);
  if (existing > 0) {
    const err = new Error(`Shipment "${aggregateId}" already exists`);
    err.status = 409;
    throw err;
  }
  if (!payload.origin || !payload.destination) {
    const err = new Error("origin and destination are required");
    err.status = 400;
    throw err;
  }
  return eventStore.append(aggregateId, "CONTAINER_CREATED", payload);
}

async function moveToShip(aggregateId, payload) {
  if (!payload.vessel) {
    const err = new Error("vessel is required");
    err.status = 400;
    throw err;
  }
  return eventStore.append(aggregateId, "LOADED_ON_SHIP", payload);
}

async function recordTemperatureSpike(aggregateId, payload) {
  if (typeof payload.temperature !== "number") {
    const err = new Error("temperature (number) is required");
    err.status = 400;
    throw err;
  }
  return eventStore.append(aggregateId, "TEMPERATURE_SPIKE", payload);
}

async function markArrived(aggregateId, payload) {
  if (!payload.port) {
    const err = new Error("port is required");
    err.status = 400;
    throw err;
  }
  return eventStore.append(aggregateId, "ARRIVED_AT_PORT", payload);
}

module.exports = { createShipment, moveToShip, recordTemperatureSpike, markArrived };