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
  // Fast-path rejection for the common (non-racing) case — a clearer error
  // than the generic version-conflict message below, and avoids doing
  // validation work for an obviously-duplicate request. This check alone
  // is NOT the safety guarantee: two concurrent creates can both read 0
  // here before either has written. expectedVersion: 0 passed to append()
  // below is what actually closes that race — append re-reads the version
  // itself right before writing, and the unique index backstops even a
  // true photo-finish where both reads land before either write.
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
  return eventStore.append(aggregateId, "CONTAINER_CREATED", eventPayload, 0, actor);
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

async function updateLocation(aggregateId, payload) {
  if (typeof payload.lat !== "number" || typeof payload.lng !== "number") {
    const err = new Error("lat and lng (numbers) are required");
    err.status = 400;
    throw err;
  }
  const { expectedVersion, actor, eventPayload } = requireExpectedVersion(payload);
  return eventStore.append(aggregateId, "LOCATION_UPDATED", eventPayload, expectedVersion, actor);
}

async function recordInspection(aggregateId, payload) {
  if (payload.result !== "pass" && payload.result !== "fail") {
    const err = new Error('result must be "pass" or "fail"');
    err.status = 400;
    throw err;
  }
  const { expectedVersion, actor, eventPayload } = requireExpectedVersion(payload);
  return eventStore.append(aggregateId, "INSPECTION_RECORDED", eventPayload, expectedVersion, actor);
}

module.exports = { createShipment, moveToShip, recordTemperatureSpike, markArrived, updateLocation, recordInspection };