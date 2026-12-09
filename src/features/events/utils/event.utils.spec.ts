import { describe, expect, it } from 'vitest';

import {
  formatClockTime,
  formatEventDate,
  formatEventDateLong,
  getEventStatusLabel,
} from './event.utils';

describe('getEventStatusLabel', () => {
  it('returns Live for live events', () => {
    expect(getEventStatusLabel('live')).toBe('Live');
  });

  it('returns Upcoming for upcoming events', () => {
    expect(getEventStatusLabel('upcoming')).toBe('Upcoming');
  });

  it('returns Finished for finished events', () => {
    expect(getEventStatusLabel('finished')).toBe('Finished');
  });
});

describe('formatEventDate', () => {
  it('formats a timestamp in local time as "day month · time"', () => {
    expect(formatEventDate('2026-08-27T18:30:00Z')).toBe('27 Aug · 21:30');
  });

  it('pads single-digit days and hours', () => {
    expect(formatEventDate('2026-03-05T06:05:00Z')).toBe('05 Mar · 08:05');
  });

  it('returns the input when it is not a valid date', () => {
    expect(formatEventDate('not-a-date')).toBe('not-a-date');
  });
});

describe('formatEventDateLong', () => {
  it('includes the weekday and year', () => {
    expect(formatEventDateLong('2026-08-27T18:30:00Z')).toBe(
      'Thu, 27 Aug 2026 · 21:30',
    );
  });

  it('returns the input when it is not a valid date', () => {
    expect(formatEventDateLong('nope')).toBe('nope');
  });
});

describe('formatClockTime', () => {
  it('formats a timestamp as HH:MM:SS', () => {
    expect(formatClockTime('2026-08-27T18:30:05Z')).toMatch(
      /^\d{2}:\d{2}:\d{2}$/,
    );
  });

  it('returns an empty string for an invalid date', () => {
    expect(formatClockTime('nope')).toBe('');
  });
});
