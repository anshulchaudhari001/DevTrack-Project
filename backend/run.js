// Forward asynchronous route errors to the shared Express error handler.
module.exports = (handler) => (req, res, next) => Promise.resolve(handler(req, res)).catch(next)
