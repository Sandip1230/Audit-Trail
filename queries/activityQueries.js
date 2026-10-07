const eventStore = require("../services/eventStore");

async function listRecentActivity(limit) {
  return eventStore.listRecentEvents(limit);
}

module.exports = { listRecentActivity };
