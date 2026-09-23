const eventStore = require("../services/eventStore");

const ACTOR = "test-actor";

describe("eventStore.append", () => {
  test("assigns sequential versions per aggregate", async () => {
    const first = await eventStore.append("CNT-A", "CONTAINER_CREATED", { origin: "Rotterdam", destination: "NY" }, undefined, ACTOR);
    const second = await eventStore.append("CNT-A", "LOADED_ON_SHIP", { vessel: "MSC Aurora" }, undefined, ACTOR);
    expect(first.version).toBe(1);
    expect(second.version).toBe(2);
  });

  test("records the actor on the appended event", async () => {
    const event = await eventStore.append("CNT-A2", "CONTAINER_CREATED", { origin: "X", destination: "Y" }, undefined, "priya");
    expect(event.actor).toBe("priya");
  });

  test("rejects a stale expectedVersion with 409", async () => {
    await eventStore.append("CNT-B", "CONTAINER_CREATED", { origin: "X", destination: "Y" }, undefined, ACTOR);
    await expect(eventStore.append("CNT-B", "LOADED_ON_SHIP", { vessel: "V" }, 0, ACTOR)).rejects.toMatchObject({
      status: 409,
    });
  });

  test("accepts a matching expectedVersion", async () => {
    await eventStore.append("CNT-C", "CONTAINER_CREATED", { origin: "X", destination: "Y" }, undefined, ACTOR);
    const event = await eventStore.append("CNT-C", "LOADED_ON_SHIP", { vessel: "V" }, 1, ACTOR);
    expect(event.version).toBe(2);
  });

  test("maps a true concurrent-write race to 409 via the unique index", async () => {
    await eventStore.append("CNT-D", "CONTAINER_CREATED", { origin: "X", destination: "Y" }, undefined, ACTOR);
    // Both commands read version 1 as current and both attempt to write
    // version 2 — simulates two requests that raced past the version
    // check before either had written. The unique (aggregateId, version)
    // index is what actually decides the winner.
    const results = await Promise.allSettled([
      eventStore.append("CNT-D", "LOADED_ON_SHIP", { vessel: "A" }, 1, ACTOR),
      eventStore.append("CNT-D", "LOADED_ON_SHIP", { vessel: "B" }, 1, ACTOR),
    ]);
    const statuses = results.map((r) => (r.status === "fulfilled" ? "ok" : r.reason.status));
    expect(statuses.filter((s) => s === "ok")).toHaveLength(1);
    expect(statuses.filter((s) => s === 409)).toHaveLength(1);
  });

  test("emits an 'event' for the projection worker on every append", async () => {
    const handler = jest.fn();
    eventStore.emitter.once("event", handler);
    await eventStore.append("CNT-E", "CONTAINER_CREATED", { origin: "X", destination: "Y" }, undefined, ACTOR);
    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler.mock.calls[0][0]).toMatchObject({ aggregateId: "CNT-E", eventType: "CONTAINER_CREATED" });
  });
});

describe("eventStore reads", () => {
  test("getEvents returns events in version order", async () => {
    await eventStore.append("CNT-F", "CONTAINER_CREATED", { origin: "X", destination: "Y" }, undefined, ACTOR);
    await eventStore.append("CNT-F", "LOADED_ON_SHIP", { vessel: "V" }, undefined, ACTOR);
    await eventStore.append("CNT-F", "ARRIVED_AT_PORT", { port: "P" }, undefined, ACTOR);
    const events = await eventStore.getEvents("CNT-F");
    expect(events.map((e) => e.version)).toEqual([1, 2, 3]);
  });

  test("getLatestVersion returns 0 for an unknown aggregate", async () => {
    expect(await eventStore.getLatestVersion("NOPE")).toBe(0);
  });
});
