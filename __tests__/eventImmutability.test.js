const Event = require("../models/Event");

async function seedEvent(overrides = {}) {
  return Event.create({
    aggregateId: "CNT-TEST-1",
    eventType: "CONTAINER_CREATED",
    payload: { origin: "Rotterdam", destination: "New York" },
    version: 1,
    actor: "test-user",
    ...overrides,
  });
}

describe("Event store immutability audit", () => {
  const updateMethods = ["updateOne", "updateMany", "findOneAndUpdate"];
  const deleteMethods = ["deleteOne", "deleteMany", "findOneAndDelete"];

  test.each(updateMethods)("blocks Event.%s", async (method) => {
    await seedEvent();
    await expect(Event[method]({ aggregateId: "CNT-TEST-1" }, { eventType: "TAMPERED" })).rejects.toThrow(
      /append-only/
    );
  });

  test.each(deleteMethods)("blocks Event.%s", async (method) => {
    await seedEvent();
    await expect(Event[method]({ aggregateId: "CNT-TEST-1" })).rejects.toThrow(/append-only/);
  });

  test("blocks document.remove() and document.deleteOne()", async () => {
    const event = await seedEvent();
    expect(() => event.remove()).toThrow(/append-only/);
    expect(() => event.deleteOne()).toThrow(/append-only/);
  });

  test("enforces uniqueness on (aggregateId, version) — no two events can claim the same version", async () => {
    await seedEvent();
    await expect(seedEvent({ eventType: "LOADED_ON_SHIP", payload: {} })).rejects.toThrow();
  });

  test("still allows a normal append of the next version", async () => {
    await seedEvent();
    const second = await seedEvent({ eventType: "LOADED_ON_SHIP", payload: { vessel: "MSC Aurora" }, version: 2 });
    expect(second.version).toBe(2);
  });

  test("actor is required at the schema level", async () => {
    await expect(
      Event.create({ aggregateId: "CNT-TEST-2", eventType: "CONTAINER_CREATED", payload: {}, version: 1 })
    ).rejects.toThrow();
  });
});
