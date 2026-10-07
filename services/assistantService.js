const { GoogleGenAI } = require("@google/genai");

let client = null;

function isConfigured() {
  return Boolean(process.env.GEMINI_API_KEY);
}

function getClient() {
  if (!isConfigured()) return null;
  if (!client) client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  return client;
}

function formatEvent(event) {
  return `v${event.version} [${event.eventType}] by ${event.actor} at ${event.timestamp}: ${JSON.stringify(event.payload)}`;
}

// Answers a question about one shipment, grounded only in its own
// immutable event log — the whole point of an audit trail is that the
// assistant can't say anything the log doesn't back up.
async function askAboutShipment({ state, events, question }) {
  const ai = getClient();
  if (!ai) {
    const err = new Error("AI Assistant is not configured — set GEMINI_API_KEY to enable it.");
    err.status = 503;
    throw err;
  }

  const systemPrompt = `You are the AI Assistant for an event-sourced shipping audit trail. Answer questions about this one shipment using only the event log and current state given below — never invent events, dates, or actors that aren't present. If the answer isn't in the data, say so plainly instead of guessing. Respond in plain text only — no markdown (no **, *, #, bullet lists, or code fences); this is rendered as plain text, not markdown.

Shipment: ${state.aggregateId}
Current state: ${JSON.stringify(state)}

Full event history (chronological, immutable):
${events.map(formatEvent).join("\n")}`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.8-flash",
      contents: question,
      config: {
        systemInstruction: systemPrompt,
      },
    });
    return response.text ?? "";
  } catch (err) {
    throw wrapGeminiError(err);
  }
}

// The SDK's ApiError carries the real HTTP status in .status, but .message
// is the raw JSON response body as a string — not something to show a user
// directly. Unwrap it to the actual message Gemini sent, falling back to a
// generic one if the body isn't the shape we expect.
function wrapGeminiError(err) {
  let message = "The AI Assistant couldn't get an answer right now — please try again.";
  try {
    const parsed = JSON.parse(err.message);
    if (parsed?.error?.message) message = parsed.error.message;
  } catch {
    // err.message wasn't JSON — keep the generic fallback above
  }
  const wrapped = new Error(message);
  wrapped.status = err.status || 502;
  return wrapped;
}

module.exports = { askAboutShipment, isConfigured };
