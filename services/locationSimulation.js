const ShipmentReadModel = require("../models/ShipmentReadModel");
const eventStore = require("./eventStore");

// A clearly-labeled stand-in for real GPS tracking — every event this
// writes carries actor "Simulation Engine" and payload.simulated: true,
// so the audit trail (and the UI) never presents it as a real position.
const SIMULATION_ACTOR = "Simulation Engine";
const STEP_FRACTION = 0.18;
const ARRIVE_EPSILON_KM = 60;

// The same five ports the "Update Location" quick-action buttons use —
// duplicated here rather than imported, since client/ and the backend
// are separate npm packages with no shared module boundary.
const PORTS = [
  { label: "Rotterdam", lat: 51.9225, lng: 4.47917 },
  { label: "New York", lat: 40.7128, lng: -74.006 },
  { label: "Singapore", lat: 1.3521, lng: 103.8198 },
  { label: "Mumbai", lat: 19.076, lng: 72.8777 },
  { label: "Dubai", lat: 25.2048, lng: 55.2708 },
];

function findPort(label) {
  if (!label) return null;
  const normalized = label.trim().toLowerCase();
  return PORTS.find((p) => p.label.toLowerCase() === normalized) || null;
}

function toRad(deg) {
  return (deg * Math.PI) / 180;
}

function haversineDistanceKm(a, b) {
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Straight-line interpolation toward the destination port — not a real
// great-circle shipping route, just enough movement to visualize
// progress on the map between here and arrival.
function nextPosition(current, destinationLabel) {
  const target = findPort(destinationLabel);
  if (!target) return null;
  if (haversineDistanceKm(current, target) <= ARRIVE_EPSILON_KM) return null;
  return {
    lat: current.lat + (target.lat - current.lat) * STEP_FRACTION,
    lng: current.lng + (target.lng - current.lng) * STEP_FRACTION,
  };
}

async function tickSimulation() {
  const shipments = await ShipmentReadModel.find({ status: "on_ship", location: { $exists: true } }).lean();
  for (const shipment of shipments) {
    const next = nextPosition(shipment.location, shipment.destination);
    if (!next) continue;
    try {
      await eventStore.append(
        shipment.aggregateId,
        "LOCATION_UPDATED",
        { lat: next.lat, lng: next.lng, simulated: true },
        shipment.version,
        SIMULATION_ACTOR
      );
    } catch (err) {
      // A real "Update Location" click may have landed between our read
      // and write (an OCC version conflict) — skip this shipment for
      // this tick, the next tick re-reads the new version.
      if (err.status !== 409) {
        console.error(`Simulation tick failed for ${shipment.aggregateId}:`, err.message);
      }
    }
  }
}

module.exports = { tickSimulation, nextPosition, haversineDistanceKm, findPort, PORTS, SIMULATION_ACTOR, ARRIVE_EPSILON_KM };
