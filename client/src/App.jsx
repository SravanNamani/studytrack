import { useRef, useState } from 'react';
import Dashboard from './components/Dashboard.jsx';
import SubjectsPage from './components/SubjectsPage.jsx';
import SessionsPage from './components/SessionsPage.jsx';

const TABS = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'subjects', label: 'Subjects & Topics' },
  { id: 'sessions', label: 'Study Log' },
];

export default function App() {
  const [tab, setTab] = useState('dashboard');
  const [message, setMessage] = useState(null); // { type: 'error' | 'success', text }
  const timer = useRef(null);

  // Child pages call notify() to show a short message at the top.
  function notify(type, text) {
    setMessage({ type, text });
    clearTimeout(timer.current); // a new message restarts the 4 second timer
    timer.current = setTimeout(() => setMessage(null), 4000);
  }

  return (
    <div className="app">
      <header className="header">
        <h1>StudyTrack</h1>
        <p className="tagline">Track your GATE preparation, topic by topic.</p>
        <nav className="tabs">
          {TABS.map((t) => (
            <button
              key={t.id}
              className={tab === t.id ? 'tab active' : 'tab'}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      {message && <div className={`alert ${message.type}`}>{message.text}</div>}

      <main>
        {tab === 'dashboard' && <Dashboard notify={notify} />}
        {tab === 'subjects' && <SubjectsPage notify={notify} />}
        {tab === 'sessions' && <SessionsPage notify={notify} />}
      </main>
    </div>
  );
}
