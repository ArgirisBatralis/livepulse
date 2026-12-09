import { describe, expect, it } from 'vitest';

import {
  HISTORY_LIMIT,
  attendeeDelta,
  createSimulation,
  phaseAt,
} from './simulation.js';

const MINUTE = 60_000;
const START = Date.parse('2026-12-09T12:00:00Z');

function makeSeed(overrides = {}) {
  return {
    id: 'evt-1',
    title: 'Test Event',
    category: 'Technology',
    startsAt: new Date(START + 10 * MINUTE).toISOString(),
    endsAt: new Date(START + 20 * MINUTE).toISOString(),
    location: 'Athens',
    attendees: 100,
    ...overrides,
  };
}

function createClock(time = START) {
  return {
    now: () => time,
    advance: (ms) => {
      time += ms;
    },
  };
}

describe('phaseAt', () => {
  const event = makeSeed();

  it('is upcoming before the start', () => {
    expect(phaseAt(event, START)).toBe('upcoming');
  });

  it('is live between start and end', () => {
    expect(phaseAt(event, START + 10 * MINUTE)).toBe('live');
  });

  it('is finished from the end onwards', () => {
    expect(phaseAt(event, START + 20 * MINUTE)).toBe('finished');
  });
});

describe('attendeeDelta', () => {
  it('moves live events between -2 and +5', () => {
    expect(attendeeDelta('live', () => 0)).toBe(-2);
    expect(attendeeDelta('live', () => 0.999)).toBe(5);
  });

  it('only occasionally adds registrations to upcoming events', () => {
    expect(attendeeDelta('upcoming', () => 0.1)).toBe(1);
    expect(attendeeDelta('upcoming', () => 0.9)).toBe(0);
  });

  it('never changes finished events', () => {
    expect(attendeeDelta('finished', () => 0.999)).toBe(0);
  });
});

describe('createSimulation', () => {
  it('derives the initial status from the schedule', () => {
    const clock = createClock(START + 15 * MINUTE);
    const sim = createSimulation([makeSeed()], { now: clock.now });

    expect(sim.get('evt-1')?.status).toBe('live');
  });

  it('moves an event live, then finished, as time passes', () => {
    const clock = createClock();
    const sim = createSimulation([makeSeed()], {
      now: clock.now,
      random: () => 0.5,
    });

    clock.advance(10 * MINUTE);
    const goingLive = sim.tick();

    expect(goingLive).toContainEqual({
      type: 'event.updated',
      data: expect.objectContaining({ id: 'evt-1', status: 'live' }),
    });

    clock.advance(10 * MINUTE);
    const finishing = sim.tick();

    expect(finishing).toContainEqual({
      type: 'event.updated',
      data: expect.objectContaining({ id: 'evt-1', status: 'finished' }),
    });
  });

  it('keeps a manual status until the next schedule boundary', () => {
    const clock = createClock();
    const sim = createSimulation([makeSeed()], {
      now: clock.now,
      random: () => 0.5,
    });

    sim.setStatus('evt-1', 'live');
    sim.tick();

    expect(sim.get('evt-1')?.status).toBe('live');

    clock.advance(20 * MINUTE);
    sim.tick();

    expect(sim.get('evt-1')?.status).toBe('finished');
  });

  it('sends attendee updates only for events whose count changes', () => {
    const clock = createClock(START + 15 * MINUTE);
    const sim = createSimulation(
      [
        makeSeed({ id: 'live' }),
        makeSeed({
          id: 'done',
          startsAt: new Date(START - 20 * MINUTE).toISOString(),
          endsAt: new Date(START - 10 * MINUTE).toISOString(),
        }),
      ],
      { now: clock.now, random: () => 0.999 },
    );

    const messages = sim.tick();

    expect(messages).toEqual([
      {
        type: 'event.attendees.updated',
        data: { eventId: 'live', attendees: 105 },
      },
    ]);
  });

  it('never lets attendees drop below zero', () => {
    const clock = createClock(START + 15 * MINUTE);
    const sim = createSimulation([makeSeed({ attendees: 1 })], {
      now: clock.now,
      random: () => 0,
    });

    sim.tick();

    expect(sim.get('evt-1')?.attendees).toBe(0);
  });

  it('records attendee history, capped at the limit', () => {
    const clock = createClock(START + 15 * MINUTE);
    const sim = createSimulation([makeSeed()], {
      now: clock.now,
      random: () => 0.999,
    });

    for (let i = 0; i < HISTORY_LIMIT + 10; i += 1) {
      clock.advance(1000);
      sim.tick();
    }

    const points = sim.history()['evt-1'];

    expect(points).toHaveLength(HISTORY_LIMIT);
    expect(points?.at(-1)?.attendees).toBe(sim.get('evt-1')?.attendees);
  });

  it('returns copies, so callers cannot change its state', () => {
    const sim = createSimulation([makeSeed()], { now: () => START });

    const event = sim.get('evt-1');

    if (event) {
      event.attendees = 9999;
    }

    expect(sim.get('evt-1')?.attendees).toBe(100);
  });

  it('returns null when updating an unknown event', () => {
    const sim = createSimulation([makeSeed()], { now: () => START });

    expect(sim.setStatus('nope', 'live')).toBeNull();
  });
});
