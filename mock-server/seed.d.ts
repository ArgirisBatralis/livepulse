import type { Event } from '../src/features/events/models/event.model';

export type SeedEvent = Omit<Event, 'status'>;

export function createSeedEvents(now?: number): SeedEvent[];
