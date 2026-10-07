const shipmentCommands = require("../commands/shipmentCommands");
const { rebuildProjection } = require("../services/projectionEngine");
const reportQueries = require("../queries/reportQueries");

describe("reportQueries.getStatusBreakdown", () => {
  test("counts shipments per status", async () => {
    await shipmentCommands.createShipment("CNT-RPT-1", { origin: "A", destination: "B", actor: "test" });
    await rebuildProjection("CNT-RPT-1");

    await shipmentCommands.createShipment("CNT-RPT-2", { origin: "A", destination: "B", actor: "test" });
    await shipmentCommands.moveToShip("CNT-RPT-2", { vessel: "MSC Aurora", expectedVersion: 1, actor: "test" });
    await rebuildProjection("CNT-RPT-2");

    const breakdown = await reportQueries.getStatusBreakdown();
    expect(breakdown.created).toBeGreaterThanOrEqual(1);
    expect(breakdown.on_ship).toBeGreaterThanOrEqual(1);
  });
});

describe("reportQueries.getVolumeByDay", () => {
  test("buckets CONTAINER_CREATED events by day", async () => {
    await shipmentCommands.createShipment("CNT-RPT-3", { origin: "A", destination: "B", actor: "test" });

    const volume = await reportQueries.getVolumeByDay();
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    const todayBucket = volume.find((v) => v.date === today);
    expect(todayBucket).toBeDefined();
    expect(todayBucket.count).toBeGreaterThanOrEqual(1);
  });
});

describe("reportQueries.getTemperatureTrend", () => {
  test("returns temperature spikes in chronological order", async () => {
    await shipmentCommands.createShipment("CNT-RPT-4", { origin: "A", destination: "B", actor: "test" });
    await shipmentCommands.recordTemperatureSpike("CNT-RPT-4", { temperature: 9.5, expectedVersion: 1, actor: "test" });
    await shipmentCommands.recordTemperatureSpike("CNT-RPT-4", { temperature: 11.2, expectedVersion: 2, actor: "test" });

    const trend = await reportQueries.getTemperatureTrend();
    const ours = trend.filter((t) => t.aggregateId === "CNT-RPT-4");
    expect(ours).toHaveLength(2);
    expect(ours[0].temperature).toBe(9.5);
    expect(ours[1].temperature).toBe(11.2);
    expect(new Date(ours[0].timestamp).getTime()).toBeLessThanOrEqual(new Date(ours[1].timestamp).getTime());
  });
});

describe("reportQueries.getSummary", () => {
  test("combines all three reports", async () => {
    const summary = await reportQueries.getSummary();
    expect(summary).toHaveProperty("statusBreakdown");
    expect(summary).toHaveProperty("volumeByDay");
    expect(summary).toHaveProperty("temperatureTrend");
  });
});
