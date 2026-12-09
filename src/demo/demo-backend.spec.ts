import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '../api/http-client';
import { DEMO_TICK_MS, createDemoBackend } from './demo-backend';

describe('demo backend', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('starts with the seeded events and pre-built attendee history', () => {
    const backend = createDemoBackend();
    const events = backend.getEvents();
    const history = backend.getHistory();

    expect(events).toHaveLength(6);
    expect(events.some((event) => event.status === 'live')).toBe(true);

    const liveEvent = events.find((event) => event.status === 'live')!;
    expect(history[liveEvent.id].length).toBeGreaterThan(10);
  });

  it('pushes simulated updates to subscribers on every tick', () => {
    const backend = createDemoBackend();
    const listener = vi.fn();

    backend.subscribe(listener);
    vi.advanceTimersByTime(DEMO_TICK_MS * 5);

    expect(listener).toHaveBeenCalled();
    expect(listener.mock.calls[0][0].type).toMatch(/^event\./);
  });

  it('stops ticking once the last subscriber leaves', () => {
    const backend = createDemoBackend();
    const listener = vi.fn();

    const unsubscribe = backend.subscribe(listener);
    unsubscribe();
    vi.advanceTimersByTime(DEMO_TICK_MS * 5);

    expect(listener).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('broadcasts manual status changes', () => {
    const backend = createDemoBackend();
    const listener = vi.fn();
    backend.subscribe(listener);

    const updated = backend.setStatus('evt-005', 'live');

    expect(updated.status).toBe('live');
    expect(backend.getEvent('evt-005').status).toBe('live');
    expect(listener).toHaveBeenCalledWith({
      type: 'event.updated',
      data: updated,
    });
  });

  it('rejects unknown events and statuses like the real API', () => {
    const backend = createDemoBackend();

    expect(() => backend.getEvent('missing')).toThrow(ApiError);
    expect(() => backend.setStatus('missing', 'live')).toThrow(
      'Event not found',
    );
    expect(() => backend.setStatus('evt-001')).toThrow('Unknown status');
  });
});
