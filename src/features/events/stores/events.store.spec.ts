import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';

import { MAX_ACTIVITY_ITEMS, useEventsStore } from './events.store';
import { getEvents } from '../services/events.service';
import type { Event } from '../models/event.model';
import {
  finishedEvent,
  liveEvent,
  upcomingEvent,
} from '../testing/event-fixtures';

vi.mock('../services/events.service', () => ({
  getEvents: vi.fn(),
}));

const mockedGetEvents = vi.mocked(getEvents);

describe('useEventsStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  it('loads events successfully', async () => {
    mockedGetEvents.mockResolvedValue([
      {
        id: 'evt-001',
        title: 'Frontend Architecture Meetup',
        category: 'Technology',
        status: 'live',
        startsAt: '2026-08-27T18:30:00Z',
        location: 'Athens',
        attendees: 184,
      },
    ]);

    const store = useEventsStore();

    await store.fetchEvents();

    expect(store.events).toHaveLength(1);
    expect(store.events[0]?.title).toBe('Frontend Architecture Meetup');
    expect(store.loading).toBe(false);
    expect(store.error).toBeNull();
  });

  it('updates an existing event from a WebSocket message', async () => {
    mockedGetEvents.mockResolvedValue([
      {
        id: 'evt-001',
        title: 'Frontend Architecture Meetup',
        category: 'Technology',
        status: 'live',
        startsAt: '2026-08-27T18:30:00Z',
        location: 'Athens',
        attendees: 184,
      },
    ]);

    const store = useEventsStore();

    await store.fetchEvents();

    store.handleSocketMessage({
      type: 'event.updated',
      data: {
        id: 'evt-001',
        title: 'Frontend Architecture Meetup',
        category: 'Technology',
        status: 'finished',
        startsAt: '2026-08-27T18:30:00Z',
        location: 'Athens',
        attendees: 190,
      },
    });

    expect(store.events[0]?.status).toBe('finished');
    expect(store.events[0]?.attendees).toBe(190);
  });

  it('updates attendees from a WebSocket message', async () => {
    mockedGetEvents.mockResolvedValue([
      {
        id: 'evt-001',
        title: 'Frontend Architecture Meetup',
        category: 'Technology',
        status: 'live',
        startsAt: '2026-08-27T18:30:00Z',
        location: 'Athens',
        attendees: 184,
      },
    ]);

    const store = useEventsStore();

    await store.fetchEvents();

    store.handleSocketMessage({
      type: 'event.attendees.updated',
      data: {
        eventId: 'evt-001',
        attendees: 250,
      },
    });

    expect(store.events[0]?.attendees).toBe(250);
  });

  it('ignores attendee updates for unknown events', async () => {
    mockedGetEvents.mockResolvedValue([
      {
        id: 'evt-001',
        title: 'Frontend Architecture Meetup',
        category: 'Technology',
        status: 'live',
        startsAt: '2026-08-27T18:30:00Z',
        location: 'Athens',
        attendees: 184,
      },
    ]);

    const store = useEventsStore();

    await store.fetchEvents();

    store.handleSocketMessage({
      type: 'event.attendees.updated',
      data: {
        eventId: 'evt-999',
        attendees: 500,
      },
    });

    expect(store.events[0]?.attendees).toBe(184);
  });

  it('stores an error when loading events fails', async () => {
    mockedGetEvents.mockRejectedValue(new Error('Network error'));

    const store = useEventsStore();

    await store.fetchEvents();

    expect(store.events).toEqual([]);
    expect(store.loading).toBe(false);
    expect(store.error).toBe('Network error');
  });

  it('filters events by status', async () => {
    mockedGetEvents.mockResolvedValue([
      {
        id: 'evt-001',
        title: 'Live Event',
        category: 'Technology',
        status: 'live',
        startsAt: '2026-08-27T18:30:00Z',
        location: 'Athens',
        attendees: 184,
      },
      {
        id: 'evt-002',
        title: 'Upcoming Event',
        category: 'Technology',
        status: 'upcoming',
        startsAt: '2026-08-28T09:00:00Z',
        location: 'Thessaloniki',
        attendees: 320,
      },
    ]);

    const store = useEventsStore();

    await store.fetchEvents();

    store.setStatusFilter('live');

    expect(store.filteredEvents).toHaveLength(1);
    expect(store.filteredEvents[0]?.status).toBe('live');
  });

  it('calculates the number of live events', async () => {
    mockedGetEvents.mockResolvedValue([
      {
        id: 'evt-001',
        title: 'Live Event 1',
        category: 'Technology',
        status: 'live',
        startsAt: '2026-08-27T18:30:00Z',
        location: 'Athens',
        attendees: 184,
      },
      {
        id: 'evt-002',
        title: 'Live Event 2',
        category: 'Technology',
        status: 'live',
        startsAt: '2026-08-27T19:30:00Z',
        location: 'Patras',
        attendees: 140,
      },
      {
        id: 'evt-003',
        title: 'Upcoming Event',
        category: 'Design',
        status: 'upcoming',
        startsAt: '2026-08-28T09:00:00Z',
        location: 'Thessaloniki',
        attendees: 320,
      },
    ]);

    const store = useEventsStore();

    await store.fetchEvents();

    expect(store.liveEventsCount).toBe(2);
  });
});

describe('useEventsStore — live activity', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  async function storeWith(events: Event[]) {
    mockedGetEvents.mockResolvedValue(events.map((event) => ({ ...event })));

    const store = useEventsStore();

    await store.fetchEvents();

    return store;
  }

  it('counts events per status and totals attendees', async () => {
    const store = await storeWith([liveEvent, upcomingEvent, finishedEvent]);

    expect(store.statusCounts).toEqual({ live: 1, upcoming: 1, finished: 1 });
    expect(store.totalAttendees).toBe(600);
  });

  it('records attendee changes as activity and deltas', async () => {
    const store = await storeWith([liveEvent]);

    store.handleSocketMessage({
      type: 'event.attendees.updated',
      data: { eventId: 'evt-001', attendees: 187 },
    });

    expect(store.attendeeDeltas['evt-001']?.delta).toBe(3);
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
