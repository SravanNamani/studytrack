import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { formatDate, formatMinutes, todayInput } from '../utils.js';

const EMPTY_FORM = { topic: '', minutes: '', date: todayInput(), note: '' };

export default function SessionsPage({ notify }) {
  const [topics, setTopics] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  async function load() {
    try {
      const [t, s] = await Promise.all([api.getTopics(), api.getSessions()]);
      setTopics(t);
      setSessions(s);
    } catch (err) {
      notify('error', err.message);
    }
  }

  useEffect(() => {
    load();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const minutes = Number(form.minutes);
    if (!form.topic) return notify('error', 'Pick a topic');
    if (!Number.isInteger(minutes) || minutes < 5 || minutes > 600) {
      return notify('error', 'Minutes must be a whole number between 5 and 600');
    }
    setSaving(true); // disables the button so a double click does not save twice
    try {
      // "2026-12-18" alone is read as UTC midnight, which can be in the future
      // for users east of UTC (like IST). Adding T00:00 makes it local midnight.
      const date = new Date(`${form.date}T00:00`).toISOString();
      await api.createSession({ ...form, minutes, date });
      setForm({ ...EMPTY_FORM, date: todayInput() });
      notify('success', 'Study session saved');
      load();
    } catch (err) {
      notify('error', err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(session) {
    try {
      await api.deleteSession(session._id);
      load();
    } catch (err) {
      notify('error', err.message);
    }
  }

  return (
    <div className="split">
      <aside className="card">
        <h2>Log a study session</h2>
        {topics.length === 0 ? (
          <p className="muted">Add a subject and topics first.</p>
        ) : (
          <form onSubmit={handleSubmit} className="form">
            <select value={form.topic} onChange={(e) => update('topic', e.target.value)}>
              <option value="">Choose a topic</option>
              {topics.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.subject?.name} · {t.title}
                </option>
              ))}
            </select>
            <input
              type="number"
              placeholder="Minutes studied"
              value={form.minutes}
              onChange={(e) => update('minutes', e.target.value)}
            />
            <input type="date" max={todayInput()} value={form.date} onChange={(e) => update('date', e.target.value)} />
            <input placeholder="Note (optional)" value={form.note} onChange={(e) => update('note', e.target.value)} />
            <button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save session'}
            </button>
          </form>
        )}
      </aside>

      <section className="card">
        <h2>Recent sessions</h2>
        {sessions.length === 0 ? (
          <p className="muted">No sessions logged yet.</p>
        ) : (
          <ul className="list">
            {sessions.map((s) => (
              <li key={s._id} className="row">
                <div>
                  <strong>{s.topic?.title ?? 'Deleted topic'}</strong>
                  <span className="muted">
                    {' '}
                    · {s.topic?.subject?.name} · {formatDate(s.date)} · {formatMinutes(s.minutes)}
                  </span>
                  {s.note && <div className="muted small-text">{s.note}</div>}
                </div>
                <button className="danger small" onClick={() => handleDelete(s)}>
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
