const mongoose = require('mongoose');
const AppError = require('../utils/AppError');

// Stops requests like /api/topics/abc early with a clear 400,
// instead of letting Mongoose throw a CastError deep inside a query.
function validateObjectId(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return next(new AppError(`Invalid id: ${req.params.id}`, 400));
  }
  next();
}

module.exports = validateObjectId;
