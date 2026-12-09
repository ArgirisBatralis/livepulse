export type EventStatus = 'live' | 'upcoming' | 'finished';

export interface Event {
  id: string;
  title: string;
  category: string;
  status: EventStatus;
  startsAt: string;
  endsAt: string;
  location: string;
  attendees: number;
}

export interface AttendeePoint {
  at: string;
  attendees: number;
}

export type AttendeeHistory = Record<string, AttendeePoint[]>;

export type EventActivity =
  | {
      id: number;
      at: string;
      kind: 'attendees';
      eventId: string;
      title: string;
      from: number;
      to: number;
    }
  | {
      id: number;
      at: string;
      kind: 'status';
      eventId: string;
      title: string;
      status: EventStatus;
    }
  | {
      id: number;
      at: string;
      kind: 'connection';
      state: 'connected' | 'reconnecting';
    };

export interface UpdateEventRequest {
  status?: EventStatus;
}

export type EventSocketMessage =
  | {
      type: 'event.updated';
      data: Event;
    }
  | {
      type: 'event.attendees.updated';
      data: {
        eventId: string;
        attendees: number;
      };
    };
