const mongoose = require("mongoose");

const temperatureLogEntrySchema = new mongoose.Schema(
  {
    temperature: { type: Number, required: true },
    at: { type: Date, required: true },
  },
  { _id: false }
);

const inspectionEntrySchema = new mongoose.Schema(
  {
    result: { type: String, enum: ["pass", "fail"], required: true },
    notes: { type: String, default: "" },
    by: { type: String, required: true },
    at: { type: Date, required: true },
  },
  { _id: false }
);

const locationSchema = new mongoose.Schema(
  {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    // True when this position came from the auto-movement simulation
    // rather than a real "Update Location" action — surfaced in the UI
    // so simulated positions are never presented as real GPS tracking.
    simulated: { type: Boolean, default: false },
  },
  { _id: false }
);

const shipmentReadModelSchema = new mongoose.Schema(
  {
    aggregateId: { type: String, required: true, unique: true, index: true },
    status: { type: String, required: true },
    origin: String,
    destination: String,
    vessel: String,
    port: String,
    lastTemperature: Number,
    temperatureLog: { type: [temperatureLogEntrySchema], default: [] },
    inspections: { type: [inspectionEntrySchema], default: [] },
    location: locationSchema,
    version: { type: Number, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("ShipmentReadModel", shipmentReadModelSchema);
