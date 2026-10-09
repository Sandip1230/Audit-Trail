// Regression test: a controller function that's defined but never added to
// module.exports comes back as undefined when a route file destructures it,
// and Express throws the moment router.post()/get() receives it — which
// took the whole server down before this was caught. This test would have
// failed on that commit.
describe("route wiring", () => {
  test("query routes load without throwing", () => {
    jest.resetModules();
    expect(() => require("../routes/query.routes")).not.toThrow();
  });

  test("command routes load without throwing", () => {
    jest.resetModules();
    expect(() => require("../routes/command.routes")).not.toThrow();
  });

  test("alert routes load without throwing", () => {
    jest.resetModules();
    expect(() => require("../routes/alert.routes")).not.toThrow();
  });

  test("assistant routes load without throwing", () => {
    jest.resetModules();
    expect(() => require("../routes/assistant.routes")).not.toThrow();
  });

  test("activity routes load without throwing", () => {
    jest.resetModules();
    expect(() => require("../routes/activity.routes")).not.toThrow();
  });

  test("report routes load without throwing", () => {
    jest.resetModules();
    expect(() => require("../routes/report.routes")).not.toThrow();
  });

  test("risk routes load without throwing", () => {
    jest.resetModules();
    expect(() => require("../routes/risk.routes")).not.toThrow();
  });
});
