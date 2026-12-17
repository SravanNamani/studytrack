const request = require('supertest');
const app = require('../src/app');
const Topic = require('../src/models/Topic');
const StudySession = require('../src/models/StudySession');
require('./setup');

// Small helpers to create data through the real API.
async function createSubject(body = { name: 'Operating Systems', weightage: 9 }) {
  const res = await request(app).post('/api/subjects').send(body);
  expect(res.status).toBe(201);
  return res.body;
}
async function createTopic(subjectId, title = 'Deadlocks') {
  const res = await request(app).post('/api/topics').send({ subject: subjectId, title });
  expect(res.status).toBe(201);
  return res.body;
}

describe('Subjects API', () => {
  test('creates and lists subjects', async () => {
    const subject = await createSubject();
    expect(subject.name).toBe('Operating Systems');

    const res = await request(app).get('/api/subjects');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
  });

  test('rejects an invalid subject with field errors', async () => {
    const res = await request(app).post('/api/subjects').send({ name: 'A', weightage: 200 });
    expect(res.status).toBe(400);
    expect(res.body.details).toHaveProperty('name');
    expect(res.body.details).toHaveProperty('weightage');
  });

  test('rejects a duplicate subject name with 409', async () => {
    await createSubject();
    const res = await request(app).post('/api/subjects').send({ name: 'Operating Systems' });
    expect(res.status).toBe(409);
    expect(res.body.error).toBe('A subject with this name already exists');
  });

  test('returns 400 for a bad id and 404 for a missing one', async () => {
    expect((await request(app).get('/api/subjects/abc')).status).toBe(400);
    expect((await request(app).get('/api/subjects/64b000000000000000000000')).status).toBe(404);
  });

  test('updates a subject and ignores fields that are not allowed', async () => {
    const subject = await createSubject();
    const res = await request(app)
      .put(`/api/subjects/${subject._id}`)
      .send({ weightage: 7, createdAt: '2000-01-01' });
    expect(res.status).toBe(200);
    expect(res.body.weightage).toBe(7);
    expect(res.body.name).toBe('Operating Systems');
    expect(res.body.createdAt).toBe(subject.createdAt);
  });

  test('deleting a subject also deletes its topics and sessions', async () => {
    const subject = await createSubject();
    const topic = await createTopic(subject._id);
    await request(app).post('/api/sessions').send({ topic: topic._id, minutes: 30 });

    const res = await request(app).delete(`/api/subjects/${subject._id}`);
    expect(res.status).toBe(204);
    expect(await Topic.countDocuments()).toBe(0);
    expect(await StudySession.countDocuments()).toBe(0);
  });
});

describe('Topics API', () => {
  test('cannot create a topic for a subject that does not exist', async () => {
    const res = await request(app)
      .post('/api/topics')
      .send({ subject: '64b000000000000000000000', title: 'Paging' });
    expect(res.status).toBe(404);
  });

  test('rejects a duplicate topic title in the same subject with a clear message', async () => {
    const subject = await createSubject();
    await createTopic(subject._id, 'Paging');
    const res = await request(app).post('/api/topics').send({ subject: subject._id, title: 'Paging' });
    expect(res.status).toBe(409);
    expect(res.body.error).toBe('A topic with this title already exists in this subject');
  });

  test('saves topic notes and rejects notes over 500 characters', async () => {
    const subject = await createSubject();
    const topic = await createTopic(subject._id);
    const ok = await request(app).put(`/api/topics/${topic._id}`).send({ notes: 'Revise Banker\'s algorithm' });
    expect(ok.status).toBe(200);
    expect(ok.body.notes).toBe("Revise Banker's algorithm");
    const tooLong = await request(app).put(`/api/topics/${topic._id}`).send({ notes: 'x'.repeat(501) });
    expect(tooLong.status).toBe(400);
    expect(tooLong.body.details).toHaveProperty('notes');
  });

  test('rejects an unknown status', async () => {
    const subject = await createSubject();
    const topic = await createTopic(subject._id);
    const res = await request(app).put(`/api/topics/${topic._id}`).send({ status: 'finished' });
    expect(res.status).toBe(400);
    expect(res.body.details).toHaveProperty('status');
  });

  test('filters topics by subject and status', async () => {
    const os = await createSubject();
    const cn = await createSubject({ name: 'Computer Networks' });
    const t1 = await createTopic(os._id, 'Paging');
    await createTopic(os._id, 'Deadlocks');
    await createTopic(cn._id, 'Routing');
    await request(app).put(`/api/topics/${t1._id}`).send({ status: 'done' });

    const bySubject = await request(app).get(`/api/topics?subject=${os._id}`);
    expect(bySubject.body).toHaveLength(2);
    const done = await request(app).get('/api/topics?status=done');
    expect(done.body).toHaveLength(1);
    expect(done.body[0].subject.name).toBe('Operating Systems');
    expect((await request(app).get('/api/topics?status=xyz')).status).toBe(400);
  });

  test('marking a topic done schedules a revision, revising pushes it further', async () => {
    const subject = await createSubject();
    const topic = await createTopic(subject._id);

    const done = await request(app).put(`/api/topics/${topic._id}`).send({ status: 'done' });
    const first = new Date(done.body.nextRevisionAt);
    expect(first.getTime()).toBeGreaterThan(Date.now());

    const revised = await request(app).post(`/api/topics/${topic._id}/revise`);
    expect(revised.status).toBe(200);
    expect(revised.body.revisionCount).toBe(1);
    expect(new Date(revised.body.nextRevisionAt).getTime()).toBeGreaterThan(first.getTime());
  });

  test('cannot revise a topic that is not done', async () => {
    const subject = await createSubject();
    const topic = await createTopic(subject._id);
    const res = await request(app).post(`/api/topics/${topic._id}/revise`);
    expect(res.status).toBe(400);
  });
});

describe('Study sessions API', () => {
  test('logging a session moves a not-started topic to in progress', async () => {
    const subject = await createSubject();
    const topic = await createTopic(subject._id);
    const res = await request(app).post('/api/sessions').send({ topic: topic._id, minutes: 45 });
    expect(res.status).toBe(201);

    const updated = await Topic.findById(topic._id);
    expect(updated.status).toBe('in_progress');
  });

  test('validates minutes and future dates', async () => {
    const subject = await createSubject();
    const topic = await createTopic(subject._id);
    const tooShort = await request(app).post('/api/sessions').send({ topic: topic._id, minutes: 2 });
    expect(tooShort.status).toBe(400);

    const future = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();
    const res = await request(app).post('/api/sessions').send({ topic: topic._id, minutes: 30, date: future });
    expect(res.status).toBe(400);
    expect(res.body.details).toHaveProperty('date');
  });

  test('returns 400 when topic is missing and 400 for malformed JSON', async () => {
    const missing = await request(app).post('/api/sessions').send({ minutes: 30 });
    expect(missing.status).toBe(400);

    const bad = await request(app)
      .post('/api/sessions')
      .set('Content-Type', 'application/json')
      .send('{"minutes": 30');
    expect(bad.status).toBe(400);
    expect(bad.body.error).toMatch(/not valid JSON/);
  });
});

describe('Stats API', () => {
  test('summarises progress, minutes and due revisions', async () => {
    const subject = await createSubject();
    const t1 = await createTopic(subject._id, 'Paging');
    await createTopic(subject._id, 'Deadlocks');
    await request(app).put(`/api/topics/${t1._id}`).send({ status: 'done' });
    await request(app).post('/api/sessions').send({ topic: t1._id, minutes: 60 });

    // Pretend the revision date has already passed.
    await Topic.updateOne({ _id: t1._id }, { nextRevisionAt: new Date(Date.now() - 1000) });

    const res = await request(app).get('/api/stats');
    expect(res.status).toBe(200);
    expect(res.body.totals).toEqual({ topics: 2, done: 1, minutes: 60, minutesThisWeek: 60 });
    expect(res.body.perSubject[0].percentDone).toBe(50);
    expect(res.body.dueRevisions).toHaveLength(1);
    expect(res.body.dueRevisions[0].title).toBe('Paging');
  });
});

test('unknown routes return 404 JSON', async () => {
  const res = await request(app).get('/api/does-not-exist');
  expect(res.status).toBe(404);
  expect(res.body.error).toMatch(/Route not found/);
});
