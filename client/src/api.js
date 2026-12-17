// All calls to the backend go through this one function.
// It turns a failed response into an Error with the server's message,
// so components can simply show err.message.
async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new Error('Cannot reach the server. Is the backend running?');
  }

  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);

  if (!res.ok) {
    const details = data?.details ? ': ' + Object.values(data.details).join(', ') : '';
    throw new Error((data?.error || `Request failed (${res.status})`) + details);
  }
  return data;
}

export const api = {
  getStats: () => request('/stats'),

  getSubjects: () => request('/subjects'),
  createSubject: (body) => request('/subjects', { method: 'POST', body }),
  deleteSubject: (id) => request(`/subjects/${id}`, { method: 'DELETE' }),

  getTopics: (params = {}) => request('/topics?' + new URLSearchParams(params)),
  createTopic: (body) => request('/topics', { method: 'POST', body }),
  updateTopic: (id, body) => request(`/topics/${id}`, { method: 'PUT', body }),
  reviseTopic: (id) => request(`/topics/${id}/revise`, { method: 'POST' }),
  deleteTopic: (id) => request(`/topics/${id}`, { method: 'DELETE' }),

  getSessions: () => request('/sessions'),
  createSession: (body) => request('/sessions', { method: 'POST', body }),
  deleteSession: (id) => request(`/sessions/${id}`, { method: 'DELETE' }),
};
