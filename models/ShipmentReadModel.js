const mongoose = require("mongoose");

const temperatureLogEntrySchema = new mongoose.Schema(
  {
    temperature: { type: Number, required: true },
    at: { type: Date, required: true },
  },
  { _id: false }
);

const locationSchema = new mongoose.Schema(
  {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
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
    location: locationSchema,
    version: { type: Number, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("ShipmentReadModel", shipmentReadModelSchema);
