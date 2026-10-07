const assistantService = require("../services/assistantService");
const assistantController = require("../controllers/assistantController");
const shipmentCommands = require("../commands/shipmentCommands");
const { rebuildProjection } = require("../services/projectionEngine");

const ORIGINAL_KEY = process.env.ANTHROPIC_API_KEY;

afterEach(() => {
  if (ORIGINAL_KEY === undefined) delete process.env.ANTHROPIC_API_KEY;
  else process.env.ANTHROPIC_API_KEY = ORIGINAL_KEY;
});

describe("assistantService.isConfigured", () => {
  test("false when ANTHROPIC_API_KEY is unset", () => {
    delete process.env.ANTHROPIC_API_KEY;
    expect(assistantService.isConfigured()).toBe(false);
  });

  test("true when ANTHROPIC_API_KEY is set", () => {
    process.env.ANTHROPIC_API_KEY = "sk-ant-test-fake-key";
    expect(assistantService.isConfigured()).toBe(true);
  });
});

describe("assistantService.askAboutShipment without a configured key", () => {
  test("rejects with 503 instead of crashing or hanging", async () => {
    delete process.env.ANTHROPIC_API_KEY;
    await expect(
      assistantService.askAboutShipment({ state: { aggregateId: "X" }, events: [], question: "What happened?" })
    ).rejects.toMatchObject({ status: 503 });
  });
});

function mockRes() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

describe("assistantController.ask validation", () => {
  test("400 when question is missing", async () => {
    const req = { params: { id: "CNT-ASK-1" }, body: {} };
    const res = mockRes();
    await assistantController.ask(req, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(400);
  });

  test("400 when question is blank", async () => {
    const req = { params: { id: "CNT-ASK-1" }, body: { question: "   " } };
    const res = mockRes();
    await assistantController.ask(req, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(400);
  });

  test("404 when the shipment does not exist", async () => {
    const req = { params: { id: "CNT-ASK-NOPE" }, body: { question: "What is the status?" } };
    const res = mockRes();
    await assistantController.ask(req, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(404);
  });

  test("reaches the service (503 without a key) for a valid request on a real shipment", async () => {
    delete process.env.ANTHROPIC_API_KEY;
    await shipmentCommands.createShipment("CNT-ASK-2", { origin: "A", destination: "B", actor: "tester" });
    await rebuildProjection("CNT-ASK-2");

    const req = { params: { id: "CNT-ASK-2" }, body: { question: "What is the status?" } };
    const res = mockRes();
    const next = jest.fn();
    await assistantController.ask(req, res, next);

    // asyncHandler forwards the service's rejection to next(err), not a res.status call
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ status: 503 }));
  });
});
