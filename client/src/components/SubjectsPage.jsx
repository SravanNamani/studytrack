import { useEffect, useState } from 'react';
import { api } from '../api.js';
import TopicList from './TopicList.jsx';

export default function SubjectsPage({ notify }) {
  const [subjects, setSubjects] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [name, setName] = useState('');
  const [weightage, setWeightage] = useState('');

  async function load() {
    try {
      const data = await api.getSubjects();
      setSubjects(data);
      // Keep the current selection if it still exists, otherwise pick the first subject.
      setSelectedId((current) => (data.some((s) => s._id === current) ? current : data[0]?._id ?? null));
    } catch (err) {
      notify('error', err.message);
    }
  }

  useEffect(() => {
    load();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleAdd(e) {
    e.preventDefault();
    // Quick check in the browser; the server validates again.
    if (name.trim().length < 2) return notify('error', 'Subject name must be at least 2 characters');
    try {
      const created = await api.createSubject({
        name: name.trim(),
        weightage: weightage === '' ? 0 : Number(weightage),
      });
      setName('');
      setWeightage('');
      setSelectedId(created._id);
      notify('success', `Added subject "${created.name}"`);
      load();
    } catch (err) {
      notify('error', err.message);
    }
  }

  async function handleDelete(subject) {
    if (!window.confirm(`Delete "${subject.name}" and all its topics and sessions?`)) return;
    try {
      await api.deleteSubject(subject._id);
      notify('success', `Deleted "${subject.name}"`);
      load();
    } catch (err) {
      notify('error', err.message);
    }
  }

  const selected = subjects.find((s) => s._id === selectedId);

  return (
    <div className="split">
      <aside className="card">
        <h2>Subjects</h2>
        <form onSubmit={handleAdd} className="form">
          <input placeholder="Subject name" value={name} onChange={(e) => setName(e.target.value)} />
          <input
            type="number"
            min="0"
            max="100"
            placeholder="GATE marks (optional)"
            value={weightage}
            onChange={(e) => setWeightage(e.target.value)}
          />
          <button type="submit">Add subject</button>
        </form>

        <ul className="list">
          {subjects.map((s) => (
            <li
              key={s._id}
              className={s._id === selectedId ? 'row selectable selected' : 'row selectable'}
              onClick={() => setSelectedId(s._id)}
            >
              <span>
                {s.name} <span className="muted">({s.weightage})</span>
              </span>
              <button
                className="danger small"
                onClick={(e) => {
                  e.stopPropagation(); // do not also select the row
                  handleDelete(s);
                }}
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
        {subjects.length === 0 && <p className="muted">No subjects yet.</p>}
      </aside>

      <section className="card">
        {selected ? (
          <TopicList key={selected._id} subject={selected} notify={notify} />
        ) : (
          <p className="muted">Select or add a subject to see its topics.</p>
        )}
      </section>
    </div>
  );
}
