const AppError = require('../utils/AppError');

// Runs for any URL that no route matched.
function notFound(req, res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

// One place that turns every error into the same JSON shape:
// { error: "message", details?: { field: "message" } }
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // Mongoose schema validation failed (missing field, too long, bad enum...)
  if (err.name === 'ValidationError') {
    const details = {};
    for (const [field, e] of Object.entries(err.errors)) details[field] = e.message;
    return res.status(400).json({ error: 'Validation failed', details });
  }

  // A value could not be converted, e.g. "abc" for a number or an ObjectId
  if (err.name === 'CastError') {
    return res.status(400).json({ error: `Invalid value for ${err.path}` });
  }

  // Unique index violated (duplicate subject name or topic title)
  if (err.code === 11000) {
    const fields = Object.keys(err.keyPattern || err.keyValue || {});
    if (fields.includes('title')) {
      return res.status(409).json({ error: 'A topic with this title already exists in this subject' });
    }
    if (fields.includes('name')) {
      return res.status(409).json({ error: 'A subject with this name already exists' });
    }
    const field = fields.join(', ');
    return res.status(409).json({ error: `Duplicate value for ${field}` });
  }

  // Malformed JSON body sent by the client
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body is not valid JSON' });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ error: err.message });
  }

  // Anything else is a bug on our side: log it, hide details from the client.
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server' });
}

module.exports = { notFound, errorHandler };
