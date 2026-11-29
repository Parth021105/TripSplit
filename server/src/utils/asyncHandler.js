/**
 * Wraps async Express route handlers and forwards rejected promises
 * to the global error-handling middleware.
 * @param {Function} fn - Async Express controller (req, res, next)
 * @returns {Function}
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

export default asyncHandler;

