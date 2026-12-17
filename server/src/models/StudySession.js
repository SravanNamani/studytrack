const mongoose = require('mongoose');

const studySessionSchema = new mongoose.Schema(
  {
    topic: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Topic',
      required: [true, 'Topic is required'],
    },
    minutes: {
      type: Number,
      required: [true, 'Minutes are required'],
      min: [5, 'A session must be at least 5 minutes'],
      max: [600, 'A session cannot be more than 600 minutes'],
    },
    date: {
      type: Date,
      default: Date.now,
      validate: {
        validator: (value) => value <= new Date(Date.now() + 60 * 1000),
        message: 'Session date cannot be in the future',
      },
    },
    note: { type: String, trim: true, maxlength: [300, 'Note must be at most 300 characters'] },
  },
  { timestamps: true }
);

module.exports = mongoose.model('StudySession', studySessionSchema);
