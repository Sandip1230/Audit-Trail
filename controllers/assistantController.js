const asyncHandler = require("../middleware/asyncHandler");
const shipmentQueries = require("../queries/shipmentQueries");
const assistantService = require("../services/assistantService");

async function ask(req, res) {
  const { question } = req.body;
  if (typeof question !== "string" || !question.trim()) {
    return res.status(400).json({ error: "question is required" });
  }
  const state = await shipmentQueries.getShipmentState(req.params.id);
  if (!state) return res.status(404).json({ error: "Shipment not found" });
  const events = await shipmentQueries.getShipmentEvents(req.params.id);
  const answer = await assistantService.askAboutShipment({ state, events, question: question.trim() });
  res.json({ answer });
}

module.exports = { ask: asyncHandler(ask) };
