import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';

import {
  MAX_ACTIVITY_ITEMS,
  MAX_HISTORY_POINTS,
  useEventsStore,
} from './events.store';
import { getAttendeeHistory, getEvents } from '../services/events.service';
import type { Event } from '../models/event.model';
import {
  finishedEvent,
  liveEvent,
  makeEvent,
  upcomingEvent,
} from '../testing/event-fixtures';

vi.mock('../services/events.service', () => ({
  getEvents: vi.fn(),
  getAttendeeHistory: vi.fn(),
}));

const mockedGetEvents = vi.mocked(getEvents);
const mockedGetAttendeeHistory = vi.mocked(getAttendeeHistory);

async function storeWith(events: Event[]) {
  mockedGetEvents.mockResolvedValue(events.map((event) => ({ ...event })));

  const store = useEventsStore();

  await store.fetchEvents();

  return store;
}

beforeEach(() => {
  setActivePinia(createPinia());
  vi.clearAllMocks();
  mockedGetAttendeeHistory.mockResolvedValue({});
});

describe('useEventsStore — loading and filtering', () => {
  it('loads events successfully', async () => {
    const store = await storeWith([liveEvent]);

    expect(store.events).toHaveLength(1);
    expect(store.events[0]?.title).toBe('Frontend Architecture Meetup');
    expect(store.loading).toBe(false);
    expect(store.error).toBeNull();
  });

  it('stores an error when loading events fails', async () => {
    mockedGetEvents.mockRejectedValue(new Error('Network error'));

    const store = useEventsStore();

    await store.fetchEvents();

    expect(store.events).toEqual([]);
    expect(store.loading).toBe(false);
    expect(store.error).toBe('Network error');
  });

  it('loads attendee history alongside the events', async () => {
    mockedGetAttendeeHistory.mockResolvedValue({
      'evt-001': [{ at: '2026-08-27T18:30:00Z', attendees: 180 }],
    });

    const store = await storeWith([liveEvent]);

    expect(store.attendeeHistory['evt-001']).toHaveLength(1);
  });

  it('still loads events when the history request fails', async () => {
    mockedGetAttendeeHistory.mockRejectedValue(new Error('No history'));

    const store = await storeWith([liveEvent]);

    expect(store.events).toHaveLength(1);
    expect(store.error).toBeNull();
    expect(store.attendeeHistory).toEqual({});
  });

  it('filters events by status', async () => {
    const store = await storeWith([liveEvent, upcomingEvent]);

    store.setStatusFilter('live');

    expect(store.filteredEvents).toHaveLength(1);
    expect(store.filteredEvents[0]?.status).toBe('live');
  });

  it('counts events per status and totals attendees', async () => {
    const store = await storeWith([
      liveEvent,
      makeEvent({ id: 'evt-009', attendees: 10 }),
      upcomingEvent,
      finishedEvent,
    ]);

    expect(store.statusCounts).toEqual({ live: 2, upcoming: 1, finished: 1 });
    expect(store.liveEventsCount).toBe(2);
    expect(store.totalAttendees).toBe(610);
  });
});

describe('useEventsStore — live updates', () => {
  it('replaces an existing event from an event.updated message', async () => {
    const store = await storeWith([liveEvent]);

    store.handleSocketMessage({
      type: 'event.updated',
      data: { ...liveEvent, status: 'finished', attendees: 190 },
    });

    expect(store.events[0]?.status).toBe('finished');
    expect(store.events[0]?.attendees).toBe(190);
  });

  it('adds an unknown event from an event.updated message', async () => {
    const store = await storeWith([liveEvent]);

    store.handleSocketMessage({ type: 'event.updated', data: upcomingEvent });

    expect(store.events).toHaveLength(2);
  });

  it('updates attendees from a WebSocket message', async () => {
    const store = await storeWith([liveEvent]);

    store.handleSocketMessage({
      type: 'event.attendees.updated',
      data: { eventId: 'evt-001', attendees: 250 },
    });

    expect(store.events[0]?.attendees).toBe(250);
  });

  it('ignores attendee updates for unknown events', async () => {
    const store = await storeWith([liveEvent]);

    store.handleSocketMessage({
      type: 'event.attendees.updated',
      data: { eventId: 'evt-999', attendees: 500 },
    });

    expect(store.events[0]?.attendees).toBe(184);
    expect(store.activity).toEqual([]);
  });

  it('records attendee changes as activity, deltas and history', async () => {
    const store = await storeWith([liveEvent]);

    store.handleSocketMessage({
      type: 'event.attendees.updated',
      data: { eventId: 'evt-001', attendees: 187 },
    });

    expect(store.attendeeDeltas['evt-001']?.delta).toBe(3);
    expect(store.attendeeHistory['evt-001']?.at(-1)?.attendees).toBe(187);
    expect(store.activity[0]).toMatchObject({
      kind: 'attendees',
      eventId: 'evt-001',
      title: 'Frontend Architecture Meetup',
      from: 184,
      to: 187,
    });
  });

  it('gives each attendee update a new sequence number', async () => {
    const store = await storeWith([liveEvent]);

    store.handleSocketMessage({
      type: 'event.attendees.updated',
      data: { eventId: 'evt-001', attendees: 185 },
    });
    const firstSeq = store.attendeeDeltas['evt-001']?.seq;

    store.handleSocketMessage({
      type: 'event.attendees.updated',
      data: { eventId: 'evt-001', attendees: 186 },
    });

    expect(store.attendeeDeltas['evt-001']?.seq).not.toBe(firstSeq);
  });

  it('ignores attendee updates that change nothing', async () => {
    const store = await storeWith([liveEvent]);

    store.handleSocketMessage({
      type: 'event.attendees.updated',
      data: { eventId: 'evt-001', attendees: 184 },
    });

    expect(store.activity).toEqual([]);
    expect(store.attendeeDeltas).toEqual({});
    expect(store.attendeeHistory).toEqual({});
  });

  it('records status changes from event.updated messages', async () => {
    const store = await storeWith([upcomingEvent]);

    store.handleSocketMessage({
      type: 'event.updated',
      data: { ...upcomingEvent, status: 'live' },
    });

    expect(store.activity[0]).toMatchObject({
      kind: 'status',
      eventId: 'evt-002',
      status: 'live',
    });
  });

  it('keeps the newest activity first and caps its length', async () => {
    const store = await storeWith([liveEvent]);

    for (let i = 1; i <= MAX_ACTIVITY_ITEMS + 5; i += 1) {
      store.handleSocketMessage({
        type: 'event.attendees.updated',
        data: { eventId: 'evt-001', attendees: 184 + i },
      });
    }

    expect(store.activity).toHaveLength(MAX_ACTIVITY_ITEMS);
    expect(store.activity[0]).toMatchObject({
      to: 184 + MAX_ACTIVITY_ITEMS + 5,
    });
  });

  it('caps the attendee history per event', async () => {
    const store = await storeWith([liveEvent]);

    for (let i = 1; i <= MAX_HISTORY_POINTS + 10; i += 1) {
      store.handleSocketMessage({
        type: 'event.attendees.updated',
        data: { eventId: 'evt-001', attendees: 184 + i },
      });
    }

    const points = store.attendeeHistory['evt-001'] ?? [];

    expect(points).toHaveLength(MAX_HISTORY_POINTS);
    expect(points.at(-1)?.attendees).toBe(184 + MAX_HISTORY_POINTS + 10);
  });

  it('logs connects and reconnects, once per change', () => {
    const store = useEventsStore();

    store.setConnectionState('connecting');
    store.setConnectionState('connected');
    store.setConnectionState('connected');
    store.setConnectionState('reconnecting');

    expect(store.connectionState).toBe('reconnecting');
    expect(store.activity.map((item) => item.kind)).toEqual([
      'connection',
      'connection',
    ]);
    expect(store.activity[0]).toMatchObject({ state: 'reconnecting' });
    expect(store.activity[1]).toMatchObject({ state: 'connected' });
  });

  it('syncEvent replaces a known event and ignores unknown ones', async () => {
    const store = await storeWith([liveEvent]);

    store.syncEvent({ ...liveEvent, status: 'finished' });
    store.syncEvent(upcomingEvent);

    expect(store.events).toHaveLength(1);
    expect(store.events[0]?.status).toBe('finished');
  });
});
