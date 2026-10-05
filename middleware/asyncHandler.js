// Express 4 doesn't forward a rejected promise from an async route handler
// to error middleware on its own — without this, a thrown error in an
// async handler becomes an unhandled rejection and the request just hangs.
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = asyncHandler;
