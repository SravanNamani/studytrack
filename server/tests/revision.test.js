const { nextRevisionDate } = require('../src/utils/revision');

describe('nextRevisionDate', () => {
  const from = new Date('2026-01-01T12:00:00.000Z');

  test.each([
    [0, 3],
    [1, 7],
    [3, 30],
    [10, 30],
  ])('schedules revision count %i after %i days', (revisionCount, days) => {
    const expected = new Date(from.getTime() + days * 24 * 60 * 60 * 1000);
    expect(nextRevisionDate(revisionCount, from)).toEqual(expected);
  });
});
