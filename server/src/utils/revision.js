// Simple spaced revision: after a topic is finished, revise it after 3 days,
// then 7, then 15, then 30 days. After that it stays at 30 days.
const INTERVAL_DAYS = [3, 7, 15, 30];
const DAY_MS = 24 * 60 * 60 * 1000;

function nextRevisionDate(revisionCount, from = new Date()) {
  const index = Math.min(revisionCount, INTERVAL_DAYS.length - 1);
  return new Date(from.getTime() + INTERVAL_DAYS[index] * DAY_MS);
}

module.exports = { nextRevisionDate, INTERVAL_DAYS };
