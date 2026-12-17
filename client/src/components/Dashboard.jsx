import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { formatMinutes, formatDate } from '../utils.js';

export default function Dashboard({ notify }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    try {
      setStats(await api.getStats());
    } catch (err) {
      notify('error', err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function markRevised(topic) {
    try {
      await api.reviseTopic(topic._id);
      notify('success', `Revised "${topic.title}". Next revision scheduled.`);
      load();
    } catch (err) {
      notify('error', err.message);
    }
  }

  if (loading) return <p className="muted">Loading...</p>;
  if (!stats) return <p className="muted">Could not load the dashboard.</p>;

  const { totals, perSubject, dueRevisions } = stats;
  const overall = totals.topics === 0 ? 0 : Math.round((totals.done / totals.topics) * 100);

  return (
    <div className="stack">
      <section className="cards">
        <div className="card stat">
          <span className="stat-value">{overall}%</span>
          <span className="stat-label">Syllabus done ({totals.done}/{totals.topics} topics)</span>
        </div>
        <div className="card stat">
          <span className="stat-value">{formatMinutes(totals.minutesThisWeek)}</span>
          <span className="stat-label">Studied in the last 7 days</span>
        </div>
        <div className="card stat">
          <span className="stat-value">{formatMinutes(totals.minutes)}</span>
          <span className="stat-label">Total study time</span>
        </div>
        <div className="card stat">
          <span className="stat-value">{dueRevisions.length}</span>
          <span className="stat-label">Revisions due</span>
        </div>
      </section>

      <section className="card">
        <h2>Revisions due today</h2>
        {dueRevisions.length === 0 ? (
          <p className="muted">Nothing to revise right now.</p>
        ) : (
          <ul className="list">
            {dueRevisions.map((t) => (
              <li key={t._id} className="row">
                <div>
                  <strong>{t.title}</strong>
                  <span className="muted"> · {t.subject?.name} · due {formatDate(t.nextRevisionAt)}</span>
                </div>
                <button onClick={() => markRevised(t)}>Mark revised</button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <h2>Progress by subject</h2>
        {perSubject.length === 0 && <p className="muted">Add a subject to get started.</p>}
        {perSubject.map((s) => (
          <div key={s._id} className="progress-row">
            <div className="progress-head">
              <span>
                {s.name} <span className="muted">({s.weightage} marks)</span>
              </span>
              <span className="muted">
                {s.done}/{s.totalTopics} done · {formatMinutes(s.minutes)}
              </span>
            </div>
            <div className="bar">
              <div className="bar-fill" style={{ width: `${s.percentDone}%` }} />
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
