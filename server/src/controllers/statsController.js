const Subject = require('../models/Subject');
const Topic = require('../models/Topic');
const StudySession = require('../models/StudySession');

const DAY_MS = 24 * 60 * 60 * 1000;

// GET /api/stats -> everything the dashboard needs in one request.
async function getStats(req, res) {
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * DAY_MS);

  const [subjects, topicCounts, minutesPerSubject, weekResult, dueRevisions] = await Promise.all([
    Subject.find().sort({ weightage: -1, name: 1 }).lean(),

    // Count topics per subject and per status.
    Topic.aggregate([
      { $group: { _id: { subject: '$subject', status: '$status' }, count: { $sum: 1 } } },
    ]),

    // Total study minutes per subject (session -> topic -> subject).
    StudySession.aggregate([
      { $lookup: { from: 'topics', localField: 'topic', foreignField: '_id', as: 'topic' } },
      { $unwind: '$topic' },
      { $group: { _id: '$topic.subject', minutes: { $sum: '$minutes' } } },
    ]),

    StudySession.aggregate([
      { $match: { date: { $gte: weekAgo } } },
      { $group: { _id: null, minutes: { $sum: '$minutes' } } },
    ]),

    Topic.find({ status: 'done', nextRevisionAt: { $lte: now } })
      .populate('subject', 'name')
      .sort({ nextRevisionAt: 1 })
      .lean(),
  ]);

  const perSubject = subjects.map((subject) => {
    const id = String(subject._id);
    const counts = { not_started: 0, in_progress: 0, done: 0 };
    for (const row of topicCounts) {
      if (String(row._id.subject) === id) counts[row._id.status] = row.count;
    }
    const total = counts.not_started + counts.in_progress + counts.done;
    const minutesRow = minutesPerSubject.find((row) => String(row._id) === id);
    return {
      _id: subject._id,
      name: subject.name,
      weightage: subject.weightage,
      totalTopics: total,
      ...counts,
      percentDone: total === 0 ? 0 : Math.round((counts.done / total) * 100),
      minutes: minutesRow ? minutesRow.minutes : 0,
    };
  });

  const totals = perSubject.reduce(
    (acc, s) => ({
      topics: acc.topics + s.totalTopics,
      done: acc.done + s.done,
      minutes: acc.minutes + s.minutes,
    }),
    { topics: 0, done: 0, minutes: 0 }
  );

  res.json({
    totals: { ...totals, minutesThisWeek: weekResult[0] ? weekResult[0].minutes : 0 },
    perSubject,
    dueRevisions,
  });
}

module.exports = { getStats };
