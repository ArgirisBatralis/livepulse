import type { Event } from '../models/event.model';

export function makeEvent(overrides: Partial<Event> = {}): Event {
  return {
    id: 'evt-001',
    title: 'Frontend Architecture Meetup',
    category: 'Technology',
    status: 'live',
    startsAt: '2026-08-27T18:30:00Z',
    endsAt: '2026-08-27T21:00:00Z',
    location: 'Athens',
    attendees: 184,
    ...overrides,
  };
}

export const liveEvent = makeEvent();

export const upcomingEvent = makeEvent({
  id: 'evt-002',
  title: 'Cloud Engineering Conference',
  status: 'upcoming',
  startsAt: '2026-08-28T09:00:00Z',
  endsAt: '2026-08-28T17:00:00Z',
  location: 'Thessaloniki',
  attendees: 320,
});

export const finishedEvent = makeEvent({
  id: 'evt-003',
  title: 'Product Design Workshop',
  category: 'Design',
  status: 'finished',
  startsAt: '2026-08-26T15:00:00Z',
  endsAt: '2026-08-26T18:00:00Z',
  location: 'Patras',
  attendees: 96,
});
