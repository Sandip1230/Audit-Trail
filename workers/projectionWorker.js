const eventStore = require("../services/eventStore");
const { projectEvent } = require("../services/projectionEngine");

// Subscribes to the event store's emitter and keeps the read model in
// sync in the background, off the write path — a command returns as
// soon as its event is appended, without waiting on the projection.
function startProjectionWorker() {
  eventStore.emitter.on("event", (event) => {
    projectEvent(event).catch((err) => {
      console.error(`Projection failed for ${event.aggregateId} v${event.version}:`, err.message);
    });
  });
}

module.exports = { startProjectionWorker };
