const ShipmentReadModel = require("../models/ShipmentReadModel");
const eventStore = require("./eventStore");

// Folds a single event onto a projected state. Same semantics as the
// replay-based fold in shipmentQueries, but built to run one event at a
// time so the projection worker can apply new events incrementally
// instead of re-reading the whole history on every write.
function applyEvent(state, event) {
  switch (event.eventType) {
    case "CONTAINER_CREATED":
      return {
        aggregateId: event.aggregateId,
        status: "created",
        origin: event.payload.origin,
        destination: event.payload.destination,
        temperatureLog: [],
        inspections: [],
        version: event.version,
      };
    case "LOADED_ON_SHIP":
      if (!state) return state;
      return { ...state, status: "on_ship", vessel: event.payload.vessel, version: event.version };
    case "TEMPERATURE_SPIKE":
      if (!state) return state;
      return {
        ...state,
        lastTemperature: event.payload.temperature,
        temperatureLog: [...state.temperatureLog, { temperature: event.payload.temperature, at: event.timestamp }],
        version: event.version,
      };
    case "ARRIVED_AT_PORT":
      if (!state) return state;
      return { ...state, status: "arrived", port: event.payload.port, version: event.version };
    case "LOCATION_UPDATED":
      if (!state) return state;
      return {
        ...state,
        location: { lat: event.payload.lat, lng: event.payload.lng, simulated: Boolean(event.payload.simulated) },
        version: event.version,
      };
    case "INSPECTION_RECORDED":
      if (!state) return state;
      return {
        ...state,
        inspections: [
          ...(state.inspections || []),
          { result: event.payload.result, notes: event.payload.notes || "", by: event.actor, at: event.timestamp },
        ],
        version: event.version,
      };
    default:
      return state;
  }
}

// Replays a shipment's full event history and upserts the resulting state
// into the read model. Used for backfilling and for recovering a single
// aggregate; the projection worker (next) applies new events incrementally
// instead of calling this on every write.
async function rebuildProjection(aggregateId) {
  const events = await eventStore.getEvents(aggregateId);
  const state = events.reduce(applyEvent, null);
  if (!state) return null;
  await ShipmentReadModel.findOneAndUpdate({ aggregateId }, state, { upsert: true, new: true });
  return state;
}

// Applies one already-persisted event to the read model incrementally —
// what the projection worker calls on each new event, instead of
// rebuildProjection's full replay.
async function projectEvent(event) {
  const current = await ShipmentReadModel.findOne({ aggregateId: event.aggregateId }).lean();
  const next = applyEvent(current, event);
  if (!next) return null;
  await ShipmentReadModel.findOneAndUpdate({ aggregateId: event.aggregateId }, next, { upsert: true, new: true });
  return next;
}

module.exports = { applyEvent, rebuildProjection, projectEvent };
