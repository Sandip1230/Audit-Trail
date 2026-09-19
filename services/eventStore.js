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

async function append(aggregateId, eventType, payload) {
  const version = (await getLatestVersion(aggregateId)) + 1;
  const event = await Event.create({ aggregateId, eventType, payload, version });
  const plain = event.toObject();
  emitter.emit("event", plain); // the projection worker is the one real subscriber
  return plain;
}

async function listAggregateIds() {
  return Event.distinct("aggregateId");
}

module.exports = { getEvents, getLatestVersion, append, listAggregateIds, emitter };