const mongoose = require('mongoose');

const STATUSES = ['not_started', 'in_progress', 'done'];

const topicSchema = new mongoose.Schema(
  {
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: [true, 'Subject is required'],
    },
    title: {
      type: String,
      required: [true, 'Topic title is required'],
      trim: true,
      minlength: [2, 'Topic title must be at least 2 characters'],
      maxlength: [100, 'Topic title must be at most 100 characters'],
    },
    status: {
      type: String,
      enum: { values: STATUSES, message: 'Status must be one of: ' + STATUSES.join(', ') },
      default: 'not_started',
    },
    notes: { type: String, trim: true, maxlength: [500, 'Notes must be at most 500 characters'] },
    revisionCount: { type: Number, default: 0 },
    nextRevisionAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// The same topic title should not appear twice inside one subject.
topicSchema.index({ subject: 1, title: 1 }, { unique: true });

module.exports = mongoose.model('Topic', topicSchema);
module.exports.STATUSES = STATUSES;
