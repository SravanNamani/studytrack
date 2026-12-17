const Subject = require('../models/Subject');
const Topic = require('../models/Topic');
const StudySession = require('../models/StudySession');
const AppError = require('../utils/AppError');
const pick = require('../utils/pick');

const FIELDS = ['name', 'weightage'];

// Express 5 forwards errors thrown in async handlers to the error handler,
// so no try/catch is needed here.

async function listSubjects(req, res) {
  const subjects = await Subject.find().sort({ weightage: -1, name: 1 });
  res.json(subjects);
}

async function getSubject(req, res) {
  const subject = await Subject.findById(req.params.id);
  if (!subject) throw new AppError('Subject not found', 404);
  res.json(subject);
}

async function createSubject(req, res) {
  const subject = await Subject.create(pick(req.body, FIELDS));
  res.status(201).json(subject);
}

async function updateSubject(req, res) {
  const subject = await Subject.findByIdAndUpdate(req.params.id, pick(req.body, FIELDS), {
    new: true,
    runValidators: true,
  });
  if (!subject) throw new AppError('Subject not found', 404);
  res.json(subject);
}

// Deleting a subject also deletes its topics and their study sessions,
// so no orphan records are left in the database.
async function deleteSubject(req, res) {
  const subject = await Subject.findByIdAndDelete(req.params.id);
  if (!subject) throw new AppError('Subject not found', 404);

  const topics = await Topic.find({ subject: subject._id }, '_id');
  const topicIds = topics.map((t) => t._id);
  await StudySession.deleteMany({ topic: { $in: topicIds } });
  await Topic.deleteMany({ subject: subject._id });

  res.status(204).end();
}

module.exports = { listSubjects, getSubject, createSubject, updateSubject, deleteSubject };
