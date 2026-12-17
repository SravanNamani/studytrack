const mongoose = require('mongoose');

const subjectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Subject name is required'],
      trim: true,
      minlength: [2, 'Subject name must be at least 2 characters'],
      maxlength: [60, 'Subject name must be at most 60 characters'],
      unique: true,
    },
    weightage: {
      // Approximate GATE marks for this subject, used to sort priorities.
      type: Number,
      min: [0, 'Weightage cannot be negative'],
      max: [100, 'Weightage cannot be more than 100'],
      default: 0,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Subject', subjectSchema);
