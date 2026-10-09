const riskQueries = require("../queries/riskQueries");

describe("riskQueries.evaluateRisk (pure)", () => {
  test("a healthy shipment scores zero with no factors", () => {
    const risk = riskQueries.evaluateRisk({ status: "on_ship", lastTemperature: 4, updatedAt: new Date(), temperatureLog: [] });
    expect(risk).toEqual({ score: 0, level: "none", factors: [] });
  });

  test("an out-of-range temperature contributes its weight and a factor", () => {
    const risk = riskQueries.evaluateRisk({ status: "on_ship", lastTemperature: 9.2, updatedAt: new Date(), temperatureLog: [] });
    expect(risk.score).toBe(riskQueries.RISK_WEIGHTS.TEMPERATURE_OUT_OF_RANGE);
    expect(risk.factors).toContainEqual(expect.objectContaining({ type: "TEMPERATURE_OUT_OF_RANGE" }));
  });

  test("a stalled shipment contributes its weight and a factor", () => {
    const staleDate = new Date(Date.now() - 30 * 36e5);
    const risk = riskQueries.evaluateRisk({ status: "on_ship", lastTemperature: null, updatedAt: staleDate, temperatureLog: [] });
    expect(risk.score).toBe(riskQueries.RISK_WEIGHTS.SHIPMENT_STALLED);
    expect(risk.factors).toContainEqual(expect.objectContaining({ type: "SHIPMENT_STALLED" }));
  });

  test("repeated temperature spikes contribute their weight once the threshold count is hit", () => {
    const temperatureLog = [
      { temperature: 9, at: new Date() },
      { temperature: 10, at: new Date() },
    ];
    const risk = riskQueries.evaluateRisk({ status: "on_ship", lastTemperature: 10, updatedAt: new Date(), temperatureLog });
    expect(risk.factors).toContainEqual(expect.objectContaining({ type: "REPEATED_TEMPERATURE_SPIKES" }));
  });

  test("a single temperature spike does not trigger the repeated-spike factor", () => {
    const temperatureLog = [{ temperature: 9, at: new Date() }];
    const risk = riskQueries.evaluateRisk({ status: "on_ship", lastTemperature: 9, updatedAt: new Date(), temperatureLog });
    expect(risk.factors.find((f) => f.type === "REPEATED_TEMPERATURE_SPIKES")).toBeUndefined();
  });

  test("factors stack and the score is capped at 100", () => {
    const staleDate = new Date(Date.now() - 30 * 36e5);
    const temperatureLog = [
      { temperature: 9, at: new Date() },
      { temperature: 10, at: new Date() },
    ];
    const risk = riskQueries.evaluateRisk({ status: "on_ship", lastTemperature: 10, updatedAt: staleDate, temperatureLog });
    const expectedScore =
      riskQueries.RISK_WEIGHTS.TEMPERATURE_OUT_OF_RANGE +
      riskQueries.RISK_WEIGHTS.SHIPMENT_STALLED +
      riskQueries.RISK_WEIGHTS.REPEATED_TEMPERATURE_SPIKES;
    expect(risk.score).toBe(Math.min(expectedScore, 100));
    expect(risk.level).toBe("high");
    expect(risk.factors).toHaveLength(3);
  });

  test("an arrived shipment is never flagged as stalled regardless of age", () => {
    const staleDate = new Date(Date.now() - 100 * 36e5);
    const risk = riskQueries.evaluateRisk({ status: "arrived", lastTemperature: null, updatedAt: staleDate, temperatureLog: [] });
    expect(risk.factors.find((f) => f.type === "SHIPMENT_STALLED")).toBeUndefined();
  });

  test("a failed inspection contributes its weight and a factor naming the inspector", () => {
    const risk = riskQueries.evaluateRisk({
      status: "on_ship",
      lastTemperature: 4,
      updatedAt: new Date(),
      temperatureLog: [],
      inspections: [{ result: "fail", notes: "Seal broken", by: "dave", at: new Date() }],
    });
    expect(risk.score).toBe(riskQueries.RISK_WEIGHTS.FAILED_INSPECTION);
    expect(risk.factors).toContainEqual(
      expect.objectContaining({ type: "FAILED_INSPECTION", detail: expect.stringContaining("dave") })
    );
  });

  test("only the most recent inspection result counts toward risk", () => {
    const risk = riskQueries.evaluateRisk({
      status: "on_ship",
      lastTemperature: 4,
      updatedAt: new Date(),
      temperatureLog: [],
      inspections: [
        { result: "fail", notes: "", by: "dave", at: new Date("2026-01-01") },
        { result: "pass", notes: "", by: "erin", at: new Date("2026-01-02") },
      ],
    });
    expect(risk.factors.find((f) => f.type === "FAILED_INSPECTION")).toBeUndefined();
  });
});

describe("riskQueries.listRisk (integration)", () => {
  const shipmentCommands = require("../commands/shipmentCommands");
  const { rebuildProjection } = require("../services/projectionEngine");

  test("only returns shipments with a nonzero score, sorted highest first", async () => {
    await shipmentCommands.createShipment("CNT-RISK-1", { origin: "A", destination: "B", actor: "test" });
    await shipmentCommands.recordTemperatureSpike("CNT-RISK-1", { temperature: 12, expectedVersion: 1, actor: "test" });
    await rebuildProjection("CNT-RISK-1");

    await shipmentCommands.createShipment("CNT-RISK-2", { origin: "A", destination: "B", actor: "test" });
    await rebuildProjection("CNT-RISK-2");

    const risk = await riskQueries.listRisk();
    const ids = risk.map((r) => r.aggregateId);
    expect(ids).toContain("CNT-RISK-1");
    expect(ids).not.toContain("CNT-RISK-2");

    for (let i = 1; i < risk.length; i++) {
      expect(risk[i - 1].score).toBeGreaterThanOrEqual(risk[i].score);
    }
  });
});
