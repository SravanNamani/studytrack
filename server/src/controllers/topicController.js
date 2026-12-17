const mongoose = require('mongoose');
const Topic = require('../models/Topic');
const Subject = require('../models/Subject');
const StudySession = require('../models/StudySession');
const AppError = require('../utils/AppError');
const pick = require('../utils/pick');
const { nextRevisionDate } = require('../utils/revision');

// GET /api/topics?subject=<id>&status=<status>
async function listTopics(req, res) {
  const filter = {};
  if (req.query.subject) {
    if (!mongoose.isValidObjectId(req.query.subject)) {
      throw new AppError('Invalid subject id in query', 400);
    }
    filter.subject = req.query.subject;
  }
  if (req.query.status) {
    if (!Topic.STATUSES.includes(req.query.status)) {
      throw new AppError('Status must be one of: ' + Topic.STATUSES.join(', '), 400);
    }
    filter.status = req.query.status;
  }
  const topics = await Topic.find(filter).populate('subject', 'name').sort({ createdAt: 1 });
  res.json(topics);
}

async function createTopic(req, res) {
  const data = pick(req.body, ['subject', 'title', 'status', 'notes']);

  // Make sure the parent subject really exists before saving the topic.
  if (data.subject && mongoose.isValidObjectId(data.subject)) {
    const exists = await Subject.exists({ _id: data.subject });
    if (!exists) throw new AppError('Subject not found', 404);
  }
  if (data.status === 'done') data.nextRevisionAt = nextRevisionDate(0);

  const topic = await Topic.create(data);
  res.status(201).json(topic);
}

async function updateTopic(req, res) {
  const topic = await Topic.findById(req.params.id);
  if (!topic) throw new AppError('Topic not found', 404);

  const data = pick(req.body, ['title', 'status', 'notes']);
  const becameDone = data.status === 'done' && topic.status !== 'done';
  const leftDone = data.status && data.status !== 'done' && topic.status === 'done';

  Object.assign(topic, data);
  // First time a topic is finished, schedule its first revision.
  if (becameDone) topic.nextRevisionAt = nextRevisionDate(topic.revisionCount);
  // If it is moved back from done, it is not due for revision any more.
  if (leftDone) topic.nextRevisionAt = null;

  await topic.save(); // save() runs the schema validators
  res.json(topic);
}

// POST /api/topics/:id/revise -> the user finished a revision of this topic.
async function reviseTopic(req, res) {
  const topic = await Topic.findById(req.params.id);
  if (!topic) throw new AppError('Topic not found', 404);
  if (topic.status !== 'done') {
    throw new AppError('Only finished topics can be revised', 400);
  }
  topic.revisionCount += 1;
  topic.nextRevisionAt = nextRevisionDate(topic.revisionCount);
  await topic.save();
  res.json(topic);
}

async function deleteTopic(req, res) {
  const topic = await Topic.findByIdAndDelete(req.params.id);
  if (!topic) throw new AppError('Topic not found', 404);
  await StudySession.deleteMany({ topic: topic._id });
  res.status(204).end();
}

module.exports = { listTopics, createTopic, updateTopic, reviseTopic, deleteTopic };
