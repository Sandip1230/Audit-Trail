const eventStore = require("../services/eventStore");

// Reduces a shipment's full event history into its current state. This
// runs on every read for now — Week 3's projection engine will cache
// this into a read model instead of replaying from scratch every time.
function fold(events) {
  let state = null;

  for (const event of events) {
    switch (event.eventType) {
      case "CONTAINER_CREATED":
        state = {
          aggregateId: event.aggregateId,
          status: "created",
          ...event.payload,
          temperatureLog: [],
        };
        break;
      case "LOADED_ON_SHIP":
        if (state) {
          state.status = "on_ship";
          state.vessel = event.payload.vessel;
        }
        break;
      case "TEMPERATURE_SPIKE":
        if (state) {
          state.temperatureLog.push({ temperature: event.payload.temperature, at: event.timestamp });
          state.lastTemperature = event.payload.temperature;
        }
        break;
      case "ARRIVED_AT_PORT":
        if (state) {
          state.status = "arrived";
          state.port = event.payload.port;
        }
        break;
      default:
        break;
    }
  }

  if (state) state.version = events.length ? events[events.length - 1].version : 0;
  return state;
}

async function getShipmentState(aggregateId) {
  const events = await eventStore.getEvents(aggregateId);
  if (events.length === 0) return null;
  return fold(events);
}

async function getShipmentEvents(aggregateId) {
  return eventStore.getEvents(aggregateId);
}

async function listShipmentIds() {
  return eventStore.listAggregateIds();
}

module.exports = { getShipmentState, getShipmentEvents, listShipmentIds };