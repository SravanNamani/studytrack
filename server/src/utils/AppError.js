// A small error class so controllers can say "this is a 404" or "this is a 400"
// and the central error handler sends the right status code.
class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
  }
}

module.exports = AppError;
