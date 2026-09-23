const eventStore = require("../services/eventStore");

function requireActor(payload) {
  if (typeof payload.actor !== "string" || !payload.actor.trim()) {
    const err = new Error("actor is required");
    err.status = 400;
    throw err;
  }
  return payload.actor.trim();
}

function requireExpectedVersion(payload) {
  if (typeof payload.expectedVersion !== "number") {
    const err = new Error("expectedVersion (number) is required");
    err.status = 400;
    throw err;
  }
  const actor = requireActor(payload);
  const { expectedVersion, actor: _actor, ...eventPayload } = payload;
  return { expectedVersion, actor, eventPayload };
}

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
  const actor = requireActor(payload);
  const { actor: _actor, ...eventPayload } = payload;
  return eventStore.append(aggregateId, "CONTAINER_CREATED", eventPayload, undefined, actor);
}

async function moveToShip(aggregateId, payload) {
  if (!payload.vessel) {
    const err = new Error("vessel is required");
    err.status = 400;
    throw err;
  }
  const { expectedVersion, actor, eventPayload } = requireExpectedVersion(payload);
  return eventStore.append(aggregateId, "LOADED_ON_SHIP", eventPayload, expectedVersion, actor);
}

async function recordTemperatureSpike(aggregateId, payload) {
  if (typeof payload.temperature !== "number") {
    const err = new Error("temperature (number) is required");
    err.status = 400;
    throw err;
  }
  const { expectedVersion, actor, eventPayload } = requireExpectedVersion(payload);
  return eventStore.append(aggregateId, "TEMPERATURE_SPIKE", eventPayload, expectedVersion, actor);
}

async function markArrived(aggregateId, payload) {
  if (!payload.port) {
    const err = new Error("port is required");
    err.status = 400;
    throw err;
  }
  const { expectedVersion, actor, eventPayload } = requireExpectedVersion(payload);
  return eventStore.append(aggregateId, "ARRIVED_AT_PORT", eventPayload, expectedVersion, actor);
}

module.exports = { createShipment, moveToShip, recordTemperatureSpike, markArrived };