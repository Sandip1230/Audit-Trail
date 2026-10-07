const asyncHandler = require("../middleware/asyncHandler");

describe("asyncHandler", () => {
  test("forwards a rejected promise to next() instead of leaving it unhandled", async () => {
    const err = new Error("boom");
    const handler = asyncHandler(async () => {
      throw err;
    });
    const next = jest.fn();
    await handler({}, {}, next);
    expect(next).toHaveBeenCalledWith(err);
  });

  test("does not call next() when the handler resolves normally", async () => {
    const res = { end: jest.fn() };
    const handler = asyncHandler(async (req, res) => {
      res.end();
    });
    const next = jest.fn();
    await handler({}, res, next);
    expect(next).not.toHaveBeenCalled();
    expect(res.end).toHaveBeenCalled();
  });

  // Regression test: the wrapper previously fired Promise.resolve(fn(...))
  // without returning it, so `await handler(...)` resolved to undefined on
  // the next microtask tick regardless of how long fn() actually took. That
  // was invisible with a handler that throws synchronously (settles fast
  // enough to look correct by accident) but broke any caller — including a
  // test — trying to await real async work (e.g. a DB query) inside fn().
  // A delay long enough to span several microtask/macrotask ticks catches it.
  test("await on the wrapped handler genuinely waits for slow async work, not just a microtask tick", async () => {
    const res = { end: jest.fn() };
    const handler = asyncHandler(async (req, res) => {
      await new Promise((resolve) => setTimeout(resolve, 20));
      res.end();
    });
    const next = jest.fn();
    await handler({}, res, next);
    expect(res.end).toHaveBeenCalled();
  });
});
