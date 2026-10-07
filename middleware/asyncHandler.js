// Express 4 doesn't forward a rejected promise from an async route handler
// to error middleware on its own — without this, a thrown error in an
// async handler becomes an unhandled rejection and the request just hangs.
function asyncHandler(fn) {
  return (req, res, next) => {
    // Returning this (rather than firing it and discarding the result) costs
    // Express nothing — it never looks at a route handler's return value —
    // but it means the wrapped handler is itself awaitable. Without the
    // return, `await asyncHandler(fn)(req, res, next)` resolves to undefined
    // on the next microtask tick regardless of how long fn() actually takes,
    // which made a handler doing real async work (a DB query) untestable:
    // assertions would run before fn() had gotten anywhere.
    return Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = asyncHandler;
