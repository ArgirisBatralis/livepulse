import type {
  AttendeeHistory,
  Event,
  UpdateEventRequest,
} from '../models/event.model';

import { get, patch } from '../../../api/http-client';
import { DEMO_MODE } from '../../../app/config';
import { getDemoBackend } from '../../../demo/demo-backend';

export async function getEvents(): Promise<Event[]> {
  if (DEMO_MODE) {
    return getDemoBackend().getEvents();
  }

  return get<Event[]>('/events');
}

export async function getEventById(id: string): Promise<Event> {
  if (DEMO_MODE) {
    return getDemoBackend().getEvent(id);
  }

  return get<Event>(`/events/${id}`);
}

export async function updateEvent(
  id: string,
  payload: UpdateEventRequest,
): Promise<Event> {
  if (DEMO_MODE) {
    return getDemoBackend().setStatus(id, payload.status);
  }

  return patch<Event, UpdateEventRequest>(`/events/${id}`, payload);
}

export async function getAttendeeHistory(): Promise<AttendeeHistory> {
  if (DEMO_MODE) {
    return getDemoBackend().getHistory();
  }

  return get<AttendeeHistory>('/history');
}
