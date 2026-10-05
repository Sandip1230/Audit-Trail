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
});
