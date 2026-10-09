const shipmentCommands = require("../commands/shipmentCommands");
const eventStore = require("../services/eventStore");

const ACTOR = "test-user";

describe("shipmentCommands validation and OCC enforcement", () => {
  test("createShipment requires origin and destination", async () => {
    await expect(shipmentCommands.createShipment("CNT-V1", { actor: ACTOR })).rejects.toMatchObject({ status: 400 });
  });

  test("createShipment requires an actor", async () => {
    await expect(
      shipmentCommands.createShipment("CNT-V1B", { origin: "A", destination: "B" })
    ).rejects.toMatchObject({ status: 400 });
  });

  test("createShipment rejects a duplicate aggregateId", async () => {
    await shipmentCommands.createShipment("CNT-V2", { origin: "A", destination: "B", actor: ACTOR });
    await expect(
      shipmentCommands.createShipment("CNT-V2", { origin: "A", destination: "B", actor: ACTOR })
    ).rejects.toMatchObject({ status: 409 });
  });

  test("rejects a true concurrent double-create for the same new aggregateId", async () => {
    // Both calls start before either has written anything — simulates two
    // requests racing past the pre-check's getLatestVersion()=0 read at the
    // same time. Without expectedVersion: 0 flowing through to
    // eventStore.append, both could succeed and leave two CONTAINER_CREATED
    // events (at different versions, so the unique index wouldn't catch it).
    const results = await Promise.allSettled([
      shipmentCommands.createShipment("CNT-RACE-1", { origin: "A", destination: "B", actor: ACTOR }),
      shipmentCommands.createShipment("CNT-RACE-1", { origin: "A", destination: "B", actor: ACTOR }),
    ]);
    const statuses = results.map((r) => (r.status === "fulfilled" ? "ok" : r.reason.status));
    expect(statuses.filter((s) => s === "ok")).toHaveLength(1);
    expect(statuses.filter((s) => s === 409)).toHaveLength(1);

    const events = await eventStore.getEvents("CNT-RACE-1");
    expect(events).toHaveLength(1);
    expect(events[0].version).toBe(1);
  });

  test("moveToShip requires vessel", async () => {
    await shipmentCommands.createShipment("CNT-V3", { origin: "A", destination: "B", actor: ACTOR });
    await expect(shipmentCommands.moveToShip("CNT-V3", { expectedVersion: 1, actor: ACTOR })).rejects.toMatchObject({
      status: 400,
    });
  });

  test("moveToShip requires expectedVersion", async () => {
    await shipmentCommands.createShipment("CNT-V4", { origin: "A", destination: "B", actor: ACTOR });
    await expect(shipmentCommands.moveToShip("CNT-V4", { vessel: "MSC Aurora", actor: ACTOR })).rejects.toMatchObject({
      status: 400,
    });
  });

  test("moveToShip requires an actor", async () => {
    await shipmentCommands.createShipment("CNT-V4B", { origin: "A", destination: "B", actor: ACTOR });
    await expect(
      shipmentCommands.moveToShip("CNT-V4B", { vessel: "MSC Aurora", expectedVersion: 1 })
    ).rejects.toMatchObject({ status: 400 });
  });

  test("moveToShip rejects a stale expectedVersion", async () => {
    await shipmentCommands.createShipment("CNT-V5", { origin: "A", destination: "B", actor: ACTOR });
    await expect(
      shipmentCommands.moveToShip("CNT-V5", { vessel: "MSC Aurora", expectedVersion: 0, actor: ACTOR })
    ).rejects.toMatchObject({ status: 409 });
  });

  test("recordTemperatureSpike requires a numeric temperature", async () => {
    await shipmentCommands.createShipment("CNT-V6", { origin: "A", destination: "B", actor: ACTOR });
    await expect(
      shipmentCommands.recordTemperatureSpike("CNT-V6", { temperature: "hot", expectedVersion: 1, actor: ACTOR })
    ).rejects.toMatchObject({ status: 400 });
  });

  test("markArrived requires a port", async () => {
    await shipmentCommands.createShipment("CNT-V7", { origin: "A", destination: "B", actor: ACTOR });
    await expect(shipmentCommands.markArrived("CNT-V7", { expectedVersion: 1, actor: ACTOR })).rejects.toMatchObject({
      status: 400,
    });
  });

  test("updateLocation requires numeric lat and lng", async () => {
    await shipmentCommands.createShipment("CNT-V9", { origin: "A", destination: "B", actor: ACTOR });
    await expect(
      shipmentCommands.updateLocation("CNT-V9", { lat: "51.9", lng: 4.47, expectedVersion: 1, actor: ACTOR })
    ).rejects.toMatchObject({ status: 400 });
  });

  test("updateLocation records lat/lng and is reflected in the next version", async () => {
    await shipmentCommands.createShipment("CNT-V10", { origin: "A", destination: "B", actor: ACTOR });
    const event = await shipmentCommands.updateLocation("CNT-V10", {
      lat: 51.9225,
      lng: 4.47917,
      expectedVersion: 1,
      actor: ACTOR,
    });
    expect(event.version).toBe(2);
    expect(event.payload).toMatchObject({ lat: 51.9225, lng: 4.47917 });
  });

  test("recordInspection requires result to be pass or fail", async () => {
    await shipmentCommands.createShipment("CNT-V11", { origin: "A", destination: "B", actor: ACTOR });
    await expect(
      shipmentCommands.recordInspection("CNT-V11", { result: "maybe", expectedVersion: 1, actor: ACTOR })
    ).rejects.toMatchObject({ status: 400 });
  });

  test("recordInspection records a pass with optional notes", async () => {
    await shipmentCommands.createShipment("CNT-V12", { origin: "A", destination: "B", actor: ACTOR });
    const event = await shipmentCommands.recordInspection("CNT-V12", {
      result: "pass",
      notes: "Looked fine",
      expectedVersion: 1,
      actor: ACTOR,
    });
    expect(event.version).toBe(2);
    expect(event.payload).toMatchObject({ result: "pass", notes: "Looked fine" });
  });

  test("a full valid command sequence appends events in order and records the actor", async () => {
    await shipmentCommands.createShipment("CNT-V8", { origin: "A", destination: "B", actor: "alice" });
    const moved = await shipmentCommands.moveToShip("CNT-V8", { vessel: "MSC Aurora", expectedVersion: 1, actor: "bob" });
    const arrived = await shipmentCommands.markArrived("CNT-V8", { port: "P", expectedVersion: 2, actor: "carol" });
    expect(moved.version).toBe(2);
    expect(moved.actor).toBe("bob");
    expect(arrived.version).toBe(3);
    expect(arrived.actor).toBe("carol");
  });
});
