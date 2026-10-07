const Anthropic = require("@anthropic-ai/sdk");

let client = null;

function isConfigured() {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

function getClient() {
  if (!isConfigured()) return null;
  if (!client) client = new Anthropic();
  return client;
}

function formatEvent(event) {
  return `v${event.version} [${event.eventType}] by ${event.actor} at ${event.timestamp}: ${JSON.stringify(event.payload)}`;
}

// Answers a question about one shipment, grounded only in its own
// immutable event log — the whole point of an audit trail is that the
// assistant can't say anything the log doesn't back up.
async function askAboutShipment({ state, events, question }) {
  const anthropic = getClient();
  if (!anthropic) {
    const err = new Error("AI Assistant is not configured — set ANTHROPIC_API_KEY to enable it.");
    err.status = 503;
    throw err;
  }

  const systemPrompt = `You are the AI Assistant for an event-sourced shipping audit trail. Answer questions about this one shipment using only the event log and current state given below — never invent events, dates, or actors that aren't present. If the answer isn't in the data, say so plainly instead of guessing.

Shipment: ${state.aggregateId}
Current state: ${JSON.stringify(state)}

Full event history (chronological, immutable):
${events.map(formatEvent).join("\n")}`;

  const response = await anthropic.messages.create({
    model: "claude-opus-5-5",
    max_tokens: 1024,
    system: systemPrompt,
    messages: [{ role: "user", content: question }],
  });

  const textBlock = response.content.find((block) => block.type === "text");
  return textBlock ? textBlock.text : "";
}

module.exports = { askAboutShipment, isConfigured };
