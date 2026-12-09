import { describe, expect, it } from 'vitest';

import { nearestIndex, niceTicks, toSeries } from './chart.utils';

describe('niceTicks', () => {
  it('covers the range with round steps', () => {
    expect(niceTicks(184, 212)).toEqual([180, 190, 200, 210, 220]);
  });

  it('picks larger steps for larger ranges', () => {
    expect(niceTicks(0, 950)).toEqual([0, 500, 1000]);
  });

  it('pads a flat range so the line sits mid-chart', () => {
    const ticks = niceTicks(100, 100);

    expect(ticks[0]).toBeLessThan(100);
    expect(ticks.at(-1)).toBeGreaterThan(100);
  });
});

describe('toSeries', () => {
  const points = [
    { at: '2026-12-09T12:00:04Z', attendees: 12 },
    { at: '2026-12-09T12:00:00Z', attendees: 10 },
  ];

  it('converts and sorts points by time', () => {
    expect(toSeries(points).map((p) => p.v)).toEqual([10, 12]);
  });

  it('appends the current value when it differs from the last point', () => {
    const series = toSeries(points, {
      attendees: 15,
      at: '2026-12-09T12:00:06Z',
    });

    expect(series.map((p) => p.v)).toEqual([10, 12, 15]);
  });

  it('does not repeat the current value when it matches', () => {
    expect(toSeries(points, { attendees: 12 })).toHaveLength(2);
  });

  it('starts a series from the current value alone', () => {
    expect(toSeries([], { attendees: 7 }).map((p) => p.v)).toEqual([7]);
  });

  it('drops points with invalid timestamps', () => {
    expect(toSeries([{ at: 'nope', attendees: 1 }])).toEqual([]);
  });
});

describe('nearestIndex', () => {
  const series = [
    { t: 0, v: 1 },
    { t: 10, v: 2 },
    { t: 20, v: 3 },
  ];

  it('finds the point closest in time', () => {
    expect(nearestIndex(series, 0)).toBe(0);
    expect(nearestIndex(series, 9)).toBe(1);
    expect(nearestIndex(series, 16)).toBe(2);
    expect(nearestIndex(series, 999)).toBe(2);
  });
});
