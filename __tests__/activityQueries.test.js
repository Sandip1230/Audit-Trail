const shipmentCommands = require("../commands/shipmentCommands");
const activityQueries = require("../queries/activityQueries");

describe("activityQueries.listRecentActivity", () => {
  test("returns events across multiple shipments, most recent first", async () => {
    await shipmentCommands.createShipment("CNT-ACT-1", { origin: "A", destination: "B", actor: "alice" });
    await shipmentCommands.createShipment("CNT-ACT-2", { origin: "A", destination: "B", actor: "bob" });
    const last = await shipmentCommands.moveToShip("CNT-ACT-1", { vessel: "MSC Aurora", expectedVersion: 1, actor: "carol" });

    const activity = await activityQueries.listRecentActivity(10);
    expect(activity[0]._id.toString()).toBe(last._id.toString());

    const ids = activity.map((e) => e.aggregateId);
    expect(ids).toEqual(expect.arrayContaining(["CNT-ACT-1", "CNT-ACT-2"]));
  });

  test("respects the limit", async () => {
    await shipmentCommands.createShipment("CNT-ACT-3", { origin: "A", destination: "B", actor: "alice" });
    await shipmentCommands.createShipment("CNT-ACT-4", { origin: "A", destination: "B", actor: "alice" });
    await shipmentCommands.createShipment("CNT-ACT-5", { origin: "A", destination: "B", actor: "alice" });

    const activity = await activityQueries.listRecentActivity(2);
    expect(activity).toHaveLength(2);
  });

  test("returns an empty array when there is no activity", async () => {
    expect(await activityQueries.listRecentActivity(10)).toEqual([]);
  });
});
