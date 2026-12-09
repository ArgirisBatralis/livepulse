import type {
  AttendeeHistory,
  Event,
  UpdateEventRequest,
} from '../models/event.model';

import { get, patch } from '../../../api/http-client';

export function getEvents(): Promise<Event[]> {
  return get<Event[]>('/events');
}

export function getEventById(id: string): Promise<Event> {
  return get<Event>(`/events/${id}`);
}

export function updateEvent(
  id: string,
  payload: UpdateEventRequest,
): Promise<Event> {
  return patch<Event, UpdateEventRequest>(`/events/${id}`, payload);
}

export function getAttendeeHistory(): Promise<AttendeeHistory> {
  return get<AttendeeHistory>('/history');
}
