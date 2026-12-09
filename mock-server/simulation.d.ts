import type {
  AttendeeHistory,
  Event,
  EventSocketMessage,
  EventStatus,
} from '../src/features/events/models/event.model';
import type { SeedEvent } from './seed';

export const STATUSES: readonly EventStatus[];
export const HISTORY_LIMIT: number;

export function phaseAt(
  event: Pick<Event, 'startsAt' | 'endsAt'>,
  now: number,
): EventStatus;

export function attendeeDelta(
  status: EventStatus,
  random?: () => number,
): number;

export interface Simulation {
  list(): Event[];
  get(id: string): Event | null;
  history(): AttendeeHistory;
  setStatus(id: string, status: EventStatus): Event | null;
  tick(): EventSocketMessage[];
}

export function createSimulation(
  seedEvents: SeedEvent[],
  options?: { now?: () => number; random?: () => number },
): Simulation;
