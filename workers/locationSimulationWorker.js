const { tickSimulation } = require("../services/locationSimulation");

// Ticks on an interval (unlike projectionWorker, which reacts to the
// event emitter) since movement has to advance even when nothing else
// is happening.
function startLocationSimulation(intervalMs = 15000) {
  return setInterval(() => {
    tickSimulation().catch((err) => console.error("Location simulation tick failed:", err.message));
  }, intervalMs);
}

module.exports = { startLocationSimulation };
