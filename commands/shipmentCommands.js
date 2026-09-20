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

function requireExpectedVersion(payload) {
  if (typeof payload.expectedVersion !== "number") {
    const err = new Error("expectedVersion (number) is required");
    err.status = 400;
    throw err;
  }
  const { expectedVersion, ...eventPayload } = payload;
  return { expectedVersion, eventPayload };
}

async function moveToShip(aggregateId, payload) {
  if (!payload.vessel) {
    const err = new Error("vessel is required");
    err.status = 400;
    throw err;
  }
  const { expectedVersion, eventPayload } = requireExpectedVersion(payload);
  return eventStore.append(aggregateId, "LOADED_ON_SHIP", eventPayload, expectedVersion);
}

async function recordTemperatureSpike(aggregateId, payload) {
  if (typeof payload.temperature !== "number") {
    const err = new Error("temperature (number) is required");
    err.status = 400;
    throw err;
  }
  const { expectedVersion, eventPayload } = requireExpectedVersion(payload);
  return eventStore.append(aggregateId, "TEMPERATURE_SPIKE", eventPayload, expectedVersion);
}

async function markArrived(aggregateId, payload) {
  if (!payload.port) {
    const err = new Error("port is required");
    err.status = 400;
    throw err;
  }
  const { expectedVersion, eventPayload } = requireExpectedVersion(payload);
  return eventStore.append(aggregateId, "ARRIVED_AT_PORT", eventPayload, expectedVersion);
}

module.exports = { createShipment, moveToShip, recordTemperatureSpike, markArrived };