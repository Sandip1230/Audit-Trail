const shipmentCommands = require("../commands/shipmentCommands");
const { rebuildProjection } = require("../services/projectionEngine");
const alertQueries = require("../queries/alertQueries");
const ShipmentReadModel = require("../models/ShipmentReadModel");

describe("alertQueries.evaluateAlerts (pure)", () => {
  test("flags a temperature above the threshold", () => {
    const alerts = alertQueries.evaluateAlerts({ status: "on_ship", lastTemperature: 9.2, updatedAt: new Date() });
    expect(alerts).toContainEqual(expect.objectContaining({ type: "TEMPERATURE_OUT_OF_RANGE" }));
  });

  test("does not flag a temperature at or below the threshold", () => {
    const alerts = alertQueries.evaluateAlerts({
      status: "on_ship",
      lastTemperature: alertQueries.TEMPERATURE_THRESHOLD_C,
      updatedAt: new Date(),
    });
    expect(alerts.find((a) => a.type === "TEMPERATURE_OUT_OF_RANGE")).toBeUndefined();
  });

  test("flags a non-arrived shipment with no recent activity", () => {
    const staleDate = new Date(Date.now() - (alertQueries.STALE_HOURS + 1) * 36e5);
    const alerts = alertQueries.evaluateAlerts({ status: "on_ship", lastTemperature: null, updatedAt: staleDate });
    expect(alerts).toContainEqual(expect.objectContaining({ type: "SHIPMENT_STALLED" }));
  });

  test("does not flag a stale-looking shipment that has already arrived", () => {
    const staleDate = new Date(Date.now() - (alertQueries.STALE_HOURS + 1) * 36e5);
    const alerts = alertQueries.evaluateAlerts({ status: "arrived", lastTemperature: null, updatedAt: staleDate });
    expect(alerts.find((a) => a.type === "SHIPMENT_STALLED")).toBeUndefined();
  });

  test("a healthy, recently-updated, in-range shipment has no alerts", () => {
    const alerts = alertQueries.evaluateAlerts({ status: "on_ship", lastTemperature: 4, updatedAt: new Date() });
    expect(alerts).toEqual([]);
  });
});

describe("alertQueries.listAlerts (integration)", () => {
  test("only returns shipments that actually have an alert", async () => {
    await shipmentCommands.createShipment("CNT-ALERT-1", { origin: "A", destination: "B", actor: "test" });
    await shipmentCommands.recordTemperatureSpike("CNT-ALERT-1", { temperature: 12, expectedVersion: 1, actor: "test" });
    await rebuildProjection("CNT-ALERT-1");

    await shipmentCommands.createShipment("CNT-ALERT-2", { origin: "A", destination: "B", actor: "test" });
    await rebuildProjection("CNT-ALERT-2");

    const alerts = await alertQueries.listAlerts();
    const ids = alerts.map((a) => a.aggregateId);
    expect(ids).toContain("CNT-ALERT-1");
    expect(ids).not.toContain("CNT-ALERT-2");

    const flagged = alerts.find((a) => a.aggregateId === "CNT-ALERT-1");
    expect(flagged.alerts).toContainEqual(expect.objectContaining({ type: "TEMPERATURE_OUT_OF_RANGE" }));
  });

  test("a shipment with a stale updatedAt is flagged", async () => {
    await shipmentCommands.createShipment("CNT-ALERT-3", { origin: "A", destination: "B", actor: "test" });
    await rebuildProjection("CNT-ALERT-3");
    // { timestamps: false } as a query option is required here — with the
    // schema's timestamps: true, Mongoose otherwise auto-overwrites
    // updatedAt to "now" on every update, silently undoing this backdate.
    await ShipmentReadModel.updateOne(
      { aggregateId: "CNT-ALERT-3" },
      { $set: { updatedAt: new Date(Date.now() - 48 * 36e5) } },
      { timestamps: false }
    );

    const alerts = await alertQueries.listAlerts();
    const flagged = alerts.find((a) => a.aggregateId === "CNT-ALERT-3");
    expect(flagged).toBeDefined();
    expect(flagged.alerts).toContainEqual(expect.objectContaining({ type: "SHIPMENT_STALLED" }));
  });
});
