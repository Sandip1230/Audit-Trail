const shipmentCommands = require("../commands/shipmentCommands");
const shipmentQueries = require("../queries/shipmentQueries");
const { rebuildProjection } = require("../services/projectionEngine");

describe("shipmentQueries.listShipmentsByActor", () => {
  test("returns only shipments this actor has recorded an event on", async () => {
    await shipmentCommands.createShipment("CNT-Q1", { origin: "A", destination: "B", actor: "alice" });
    await shipmentCommands.createShipment("CNT-Q2", { origin: "A", destination: "B", actor: "bob" });
    await rebuildProjection("CNT-Q1");
    await rebuildProjection("CNT-Q2");

    const aliceShipments = await shipmentQueries.listShipmentsByActor("alice");
    expect(aliceShipments.map((s) => s.aggregateId)).toEqual(["CNT-Q1"]);
  });

  test("includes a shipment the actor touched even if someone else created it", async () => {
    await shipmentCommands.createShipment("CNT-Q3", { origin: "A", destination: "B", actor: "alice" });
    await shipmentCommands.moveToShip("CNT-Q3", { vessel: "MSC Aurora", expectedVersion: 1, actor: "bob" });
    await rebuildProjection("CNT-Q3");

    const bobShipments = await shipmentQueries.listShipmentsByActor("bob");
    expect(bobShipments.map((s) => s.aggregateId)).toContain("CNT-Q3");
  });

  test("returns an empty array for an actor with no recorded activity", async () => {
    expect(await shipmentQueries.listShipmentsByActor("nobody")).toEqual([]);
  });

  test("returned shipments include status for display", async () => {
    await shipmentCommands.createShipment("CNT-Q4", { origin: "A", destination: "B", actor: "dana" });
    await rebuildProjection("CNT-Q4");

    const shipments = await shipmentQueries.listShipmentsByActor("dana");
    expect(shipments[0]).toMatchObject({ aggregateId: "CNT-Q4", status: "created", origin: "A", destination: "B" });
  });
});
