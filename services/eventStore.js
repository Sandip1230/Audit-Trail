const EventEmitter = require("events");
const Event = require("../models/Event");

const emitter = new EventEmitter();

async function getEvents(aggregateId) {
  return Event.find({ aggregateId }).sort({ version: 1 }).lean();
}

async function getLatestVersion(aggregateId) {
  const last = await Event.findOne({ aggregateId }).sort({ version: -1 }).lean();
  return last ? last.version : 0;
}

async function append(aggregateId, eventType, payload, expectedVersion, actor) {
  const currentVersion = await getLatestVersion(aggregateId);
  if (expectedVersion !== undefined && expectedVersion !== currentVersion) {
    const err = new Error(
      `Version conflict: expected version ${expectedVersion} but shipment "${aggregateId}" is at version ${currentVersion}`
    );
    err.status = 409;
    throw err;
  }
  const version = currentVersion + 1;
  let event;
  try {
    event = await Event.create({ aggregateId, eventType, payload, version, actor });
  } catch (err) {
    // The unique (aggregateId, version) index is the real guarantee: two
    // requests can both pass the check above and still race to write the
    // same version. Whichever loses that race hits a duplicate-key error
    // here — surface it as the same 409 rather than a generic 500.
    if (err.code === 11000) {
      const conflictErr = new Error(`Version conflict: shipment "${aggregateId}" was updated concurrently, please retry`);
      conflictErr.status = 409;
      throw conflictErr;
    }
    throw err;
  }
  const plain = event.toObject();
  emitter.emit("event", plain); // the projection worker is the one real subscriber
  return plain;
}

async function listAggregateIds() {
  return Event.distinct("aggregateId");
}

async function listAggregateIdsByActor(actor) {
  return Event.distinct("aggregateId", { actor });
}

// Most recent events across every aggregate — a fleet-wide activity feed,
// not scoped to one shipment.
async function listRecentEvents(limit = 50) {
  return Event.find().sort({ timestamp: -1 }).limit(limit).lean();
}

module.exports = {
  getEvents,
  getLatestVersion,
  append,
  listAggregateIds,
  listAggregateIdsByActor,
  listRecentEvents,
  emitter,
};