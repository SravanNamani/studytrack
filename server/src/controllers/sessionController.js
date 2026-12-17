const mongoose = require('mongoose');
const StudySession = require('../models/StudySession');
const Topic = require('../models/Topic');
const AppError = require('../utils/AppError');
const pick = require('../utils/pick');

// GET /api/sessions?topic=<id>  (latest first, max 50)
async function listSessions(req, res) {
  const filter = {};
  if (req.query.topic) {
    if (!mongoose.isValidObjectId(req.query.topic)) {
      throw new AppError('Invalid topic id in query', 400);
    }
    filter.topic = req.query.topic;
  }
  const sessions = await StudySession.find(filter)
    .populate({ path: 'topic', select: 'title subject', populate: { path: 'subject', select: 'name' } })
    .sort({ date: -1, createdAt: -1 })
    .limit(50);
  res.json(sessions);
}

async function createSession(req, res) {
  const data = pick(req.body, ['topic', 'minutes', 'date', 'note']);

  let topic = null;
  if (data.topic && mongoose.isValidObjectId(data.topic)) {
    topic = await Topic.findById(data.topic);
    if (!topic) throw new AppError('Topic not found', 404);
  }

  const session = await StudySession.create(data);

  // Studying a topic that was not started moves it to "in progress".
  if (topic && topic.status === 'not_started') {
    topic.status = 'in_progress';
    await topic.save();
  }

  res.status(201).json(session);
}

async function deleteSession(req, res) {
  const session = await StudySession.findByIdAndDelete(req.params.id);
  if (!session) throw new AppError('Session not found', 404);
  res.status(204).end();
}

module.exports = { listSessions, createSession, deleteSession };
