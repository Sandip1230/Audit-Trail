const shipmentCommands = require("../commands/shipmentCommands");
const { rebuildProjection } = require("../services/projectionEngine");
const eventStore = require("../services/eventStore");
const locationSimulation = require("../services/locationSimulation");

describe("locationSimulation.haversineDistanceKm", () => {
  test("is roughly zero for the same point", () => {
    const rotterdam = locationSimulation.findPort("Rotterdam");
    expect(locationSimulation.haversineDistanceKm(rotterdam, rotterdam)).toBeCloseTo(0, 5);
  });

  test("matches the known Rotterdam-to-New-York great-circle distance", () => {
    const rotterdam = locationSimulation.findPort("Rotterdam");
    const newYork = locationSimulation.findPort("New York");
    const km = locationSimulation.haversineDistanceKm(rotterdam, newYork);
    expect(km).toBeGreaterThan(5800);
    expect(km).toBeLessThan(5950);
  });
});

describe("locationSimulation.findPort", () => {
  test("matches case-insensitively", () => {
    expect(locationSimulation.findPort("rotterdam")).toEqual(expect.objectContaining({ label: "Rotterdam" }));
  });

  test("returns null for an unknown port", () => {
    expect(locationSimulation.findPort("Atlantis")).toBeNull();
  });
});

describe("locationSimulation.nextPosition", () => {
  test("moves closer to the destination", () => {
    const start = { lat: 1.3521, lng: 103.8198 }; // Singapore
    const before = locationSimulation.haversineDistanceKm(start, locationSimulation.findPort("Rotterdam"));
    const next = locationSimulation.nextPosition(start, "Rotterdam");
    const after = locationSimulation.haversineDistanceKm(next, locationSimulation.findPort("Rotterdam"));
    expect(after).toBeLessThan(before);
  });

  test("returns null once within arrival range of the destination", () => {
    const rotterdam = locationSimulation.findPort("Rotterdam");
    const next = locationSimulation.nextPosition(rotterdam, "Rotterdam");
    expect(next).toBeNull();
  });

  test("returns null for a destination that isn't a known port", () => {
    const next = locationSimulation.nextPosition({ lat: 0, lng: 0 }, "Nowhere");
    expect(next).toBeNull();
  });
});

describe("locationSimulation.tickSimulation (integration)", () => {
  test("advances an on_ship shipment's location toward its destination", async () => {
    await shipmentCommands.createShipment("CNT-SIM-1", { origin: "Rotterdam", destination: "New York", actor: "test" });
    await shipmentCommands.moveToShip("CNT-SIM-1", { vessel: "MSC Aurora", expectedVersion: 1, actor: "test" });
    await shipmentCommands.updateLocation("CNT-SIM-1", {
      lat: locationSimulation.findPort("Rotterdam").lat,
      lng: locationSimulation.findPort("Rotterdam").lng,
      expectedVersion: 2,
      actor: "test",
    });
    await rebuildProjection("CNT-SIM-1");

    const before = await eventStore.getLatestVersion("CNT-SIM-1");
    await locationSimulation.tickSimulation();
    const after = await eventStore.getLatestVersion("CNT-SIM-1");

    expect(after).toBe(before + 1);

    const events = await eventStore.getEvents("CNT-SIM-1");
    const lastEvent = events[events.length - 1];
    expect(lastEvent.eventType).toBe("LOCATION_UPDATED");
    expect(lastEvent.actor).toBe(locationSimulation.SIMULATION_ACTOR);
    expect(lastEvent.payload.simulated).toBe(true);

    await rebuildProjection("CNT-SIM-1");
    const state = await require("../models/ShipmentReadModel").findOne({ aggregateId: "CNT-SIM-1" }).lean();
    expect(state.location.simulated).toBe(true);
  });

  test("does not move a shipment that is not on_ship", async () => {
    await shipmentCommands.createShipment("CNT-SIM-2", { origin: "Rotterdam", destination: "New York", actor: "test" });
    await rebuildProjection("CNT-SIM-2");

    const before = await eventStore.getLatestVersion("CNT-SIM-2");
    await locationSimulation.tickSimulation();
    const after = await eventStore.getLatestVersion("CNT-SIM-2");

    expect(after).toBe(before);
  });

  test("does not move a shipment with no recorded location", async () => {
    await shipmentCommands.createShipment("CNT-SIM-3", { origin: "Rotterdam", destination: "New York", actor: "test" });
    await shipmentCommands.moveToShip("CNT-SIM-3", { vessel: "MSC Aurora", expectedVersion: 1, actor: "test" });
    await rebuildProjection("CNT-SIM-3");

    const before = await eventStore.getLatestVersion("CNT-SIM-3");
    await locationSimulation.tickSimulation();
    const after = await eventStore.getLatestVersion("CNT-SIM-3");

    expect(after).toBe(before);
  });
});
