const eventStore = require("../services/eventStore");
const projectionEngine = require("../services/projectionEngine");
const ShipmentReadModel = require("../models/ShipmentReadModel");

describe("projectionEngine.applyEvent (pure reducer)", () => {
  test("folds a full event sequence into the expected final state", () => {
    const events = [
      { aggregateId: "CNT-1", eventType: "CONTAINER_CREATED", payload: { origin: "Rotterdam", destination: "New York" }, version: 1 },
      { aggregateId: "CNT-1", eventType: "LOADED_ON_SHIP", payload: { vessel: "MSC Aurora" }, version: 2 },
      { aggregateId: "CNT-1", eventType: "TEMPERATURE_SPIKE", payload: { temperature: 8.5 }, version: 3, timestamp: new Date("2026-01-03") },
      { aggregateId: "CNT-1", eventType: "ARRIVED_AT_PORT", payload: { port: "Port of NY/NJ" }, version: 4 },
    ];
    const state = events.reduce(projectionEngine.applyEvent, null);
    expect(state).toMatchObject({
      aggregateId: "CNT-1",
      status: "arrived",
      origin: "Rotterdam",
      destination: "New York",
      vessel: "MSC Aurora",
      port: "Port of NY/NJ",
      lastTemperature: 8.5,
      version: 4,
    });
    expect(state.temperatureLog).toHaveLength(1);
  });

  test("an event for an aggregate that was never created is ignored", () => {
    const state = projectionEngine.applyEvent(null, { eventType: "LOADED_ON_SHIP", payload: { vessel: "X" } });
    expect(state).toBeNull();
  });

  test("LOCATION_UPDATED folds lat/lng into state.location", () => {
    const events = [
      { aggregateId: "CNT-LOC", eventType: "CONTAINER_CREATED", payload: { origin: "A", destination: "B" }, version: 1 },
      { aggregateId: "CNT-LOC", eventType: "LOCATION_UPDATED", payload: { lat: 51.9225, lng: 4.47917 }, version: 2 },
    ];
    const state = events.reduce(projectionEngine.applyEvent, null);
    expect(state.location).toEqual({ lat: 51.9225, lng: 4.47917, simulated: false });
    expect(state.version).toBe(2);
  });

  test("LOCATION_UPDATED marks a simulated position as such", () => {
    const events = [
      { aggregateId: "CNT-LOC", eventType: "CONTAINER_CREATED", payload: { origin: "A", destination: "B" }, version: 1 },
      { aggregateId: "CNT-LOC", eventType: "LOCATION_UPDATED", payload: { lat: 1, lng: 2, simulated: true }, version: 2 },
    ];
    const state = events.reduce(projectionEngine.applyEvent, null);
    expect(state.location).toEqual({ lat: 1, lng: 2, simulated: true });
  });

  test("INSPECTION_RECORDED appends to state.inspections", () => {
    const events = [
      { aggregateId: "CNT-INS", eventType: "CONTAINER_CREATED", payload: { origin: "A", destination: "B" }, version: 1 },
      {
        aggregateId: "CNT-INS",
        eventType: "INSPECTION_RECORDED",
        payload: { result: "pass", notes: "All good" },
        actor: "alice",
        timestamp: new Date("2026-01-05"),
        version: 2,
      },
      {
        aggregateId: "CNT-INS",
        eventType: "INSPECTION_RECORDED",
        payload: { result: "fail" },
        actor: "bob",
        timestamp: new Date("2026-01-06"),
        version: 3,
      },
    ];
    const state = events.reduce(projectionEngine.applyEvent, null);
    expect(state.inspections).toEqual([
      { result: "pass", notes: "All good", by: "alice", at: new Date("2026-01-05") },
      { result: "fail", notes: "", by: "bob", at: new Date("2026-01-06") },
    ]);
    expect(state.version).toBe(3);
  });
});

describe("projectionEngine.rebuildProjection (reconstruction check)", () => {
  test("replaying a shipment's full history matches manually folding the same events", async () => {
    await eventStore.append("CNT-2", "CONTAINER_CREATED", { origin: "A", destination: "B" }, undefined, "test-actor");
    await eventStore.append("CNT-2", "LOADED_ON_SHIP", { vessel: "MSC Aurora" }, undefined, "test-actor");
    await eventStore.append("CNT-2", "TEMPERATURE_SPIKE", { temperature: 6 }, undefined, "test-actor");

    const rebuilt = await projectionEngine.rebuildProjection("CNT-2");
    const events = await eventStore.getEvents("CNT-2");
    const expected = events.reduce(projectionEngine.applyEvent, null);

    expect(rebuilt).toMatchObject({
      status: expected.status,
      vessel: expected.vessel,
      lastTemperature: expected.lastTemperature,
      version: expected.version,
    });
  });

  test("persists the rebuilt state into the read model collection", async () => {
    await eventStore.append("CNT-3", "CONTAINER_CREATED", { origin: "A", destination: "B" }, undefined, "test-actor");
    await projectionEngine.rebuildProjection("CNT-3");
    const stored = await ShipmentReadModel.findOne({ aggregateId: "CNT-3" }).lean();
    expect(stored).not.toBeNull();
    expect(stored.status).toBe("created");
  });

  test("returns null for a shipment with no events", async () => {
    expect(await projectionEngine.rebuildProjection("NOPE")).toBeNull();
  });
});

describe("projectionEngine.projectEvent (incremental, used by the worker)", () => {
  test("applying events one at a time produces the same end state as a full replay", async () => {
    const created = await eventStore.append("CNT-4", "CONTAINER_CREATED", { origin: "A", destination: "B" }, undefined, "test-actor");
    const moved = await eventStore.append("CNT-4", "LOADED_ON_SHIP", { vessel: "MSC Aurora" }, undefined, "test-actor");

    await projectionEngine.projectEvent(created);
    await projectionEngine.projectEvent(moved);

    const incremental = await ShipmentReadModel.findOne({ aggregateId: "CNT-4" }).lean();
    const replayed = await projectionEngine.rebuildProjection("CNT-4");

    expect(incremental.status).toBe(replayed.status);
    expect(incremental.vessel).toBe(replayed.vessel);
    expect(incremental.version).toBe(replayed.version);
  });
});
