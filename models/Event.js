const mongoose = require("mongoose");

const eventSchema = new mongoose.Schema({
  aggregateId: { type: String, required: true, index: true },
  eventType: { type: String, required: true },
  payload: { type: mongoose.Schema.Types.Mixed, default: {} },
  timestamp: { type: Date, default: Date.now },
  version: { type: Number, required: true },
  // Who caused this event — not real authentication, just an identifier
  // the UI asks for, so the audit trail can say who did what.
  actor: { type: String, required: true },
});

eventSchema.index({ aggregateId: 1, version: 1 }, { unique: true });

// Enforced immutability: this is not a style guideline, it's a hard
// block. Any code path that tries to mutate or remove an event — even
// something added later by mistake — fails loudly instead of silently
// corrupting the audit trail.
function blockMutation(methodName) {
  return function () {
    throw new Error(`Event store is append-only: ${methodName} is not permitted on the Event collection.`);
  };
}
["updateOne", "updateMany", "findOneAndUpdate", "deleteOne", "deleteMany", "findOneAndDelete", "findOneAndRemove"].forEach((method) => {
  eventSchema.pre(method, blockMutation(method));
});
eventSchema.methods.remove = blockMutation("document.remove");
eventSchema.methods.deleteOne = blockMutation("document.deleteOne");

module.exports = mongoose.model("Event", eventSchema);