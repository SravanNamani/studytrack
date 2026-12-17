import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { STATUS_LABELS, formatDate } from '../utils.js';

export default function TopicList({ subject, notify }) {
  const [topics, setTopics] = useState([]);
  const [title, setTitle] = useState('');
  const [filter, setFilter] = useState('');
  const [editingNotes, setEditingNotes] = useState(null);
  const [notesDraft, setNotesDraft] = useState('');

  async function load() {
    try {
      const params = { subject: subject._id };
      if (filter) params.status = filter;
      setTopics(await api.getTopics(params));
    } catch (err) {
      notify('error', err.message);
    }
  }

  useEffect(() => {
    load();
  }, [filter]); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleAdd(e) {
    e.preventDefault();
    if (title.trim().length < 2) return notify('error', 'Topic title must be at least 2 characters');
    try {
      await api.createTopic({ subject: subject._id, title: title.trim() });
      setTitle('');
      load();
    } catch (err) {
      notify('error', err.message);
    }
  }

  async function changeStatus(topic, status) {
    try {
      await api.updateTopic(topic._id, { status });
      load();
    } catch (err) {
      notify('error', err.message);
    }
  }

  async function saveNotes(topic) {
    try {
      await api.updateTopic(topic._id, { notes: notesDraft });
      setEditingNotes(null);
      load();
    } catch (err) {
      notify('error', err.message);
    }
  }

  async function handleDelete(topic) {
    if (!window.confirm(`Delete topic "${topic.title}"?`)) return;
    try {
      await api.deleteTopic(topic._id);
      load();
    } catch (err) {
      notify('error', err.message);
    }
  }

  return (
    <>
      <div className="row card-head">
        <h2>{subject.name}: topics</h2>
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">All statuses</option>
          {Object.entries(STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <form onSubmit={handleAdd} className="form inline">
        <input placeholder="New topic, e.g. Paging" value={title} onChange={(e) => setTitle(e.target.value)} />
        <button type="submit">Add topic</button>
      </form>

      {topics.length === 0 ? (
        <p className="muted">No topics here yet.</p>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>Topic</th>
              <th>Notes</th>
              <th>Status</th>
              <th>Next revision</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {topics.map((t) => (
              <tr key={t._id}>
                <td>{t.title}</td>
                <td>
                  {editingNotes === t._id ? (
                    <>
                      <textarea
                        aria-label={`Notes for ${t.title}`}
                        maxLength={500}
                        rows={3}
                        value={notesDraft}
                        onChange={(e) => setNotesDraft(e.target.value)}
                      />
                      <div className="small-text muted">{notesDraft.length}/500 characters</div>
                      <button className="small" onClick={() => saveNotes(t)}>
                        Save
                      </button>
                      <button className="small" onClick={() => setEditingNotes(null)}>
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <span>{t.notes || <span className="muted">No notes</span>}</span>
                      <button
                        className="small"
                        onClick={() => {
                          setNotesDraft(t.notes || '');
                          setEditingNotes(t._id);
                        }}
                      >
                        Edit notes
                      </button>
                    </>
                  )}
                </td>
                <td>
                  <select
                    className={`status ${t.status}`}
                    value={t.status}
                    onChange={(e) => changeStatus(t, e.target.value)}
                  >
                    {Object.entries(STATUS_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="muted">
                  {t.status === 'done' ? formatDate(t.nextRevisionAt) : '-'}
                  {t.revisionCount > 0 && ` · revised ${t.revisionCount}x`}
                </td>
                <td>
                  <button className="danger small" onClick={() => handleDelete(t)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
