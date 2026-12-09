import { computed, ref } from 'vue';
import { defineStore } from 'pinia';

import type {
  AttendeeHistory,
  Event,
  EventActivity,
  EventSocketMessage,
  EventStatus,
} from '../models/event.model';
import { getAttendeeHistory, getEvents } from '../services/events.service';

import type { WebSocketConnectionState } from '../../../api/websocket-client';

export const MAX_ACTIVITY_ITEMS = 20;
export const MAX_HISTORY_POINTS = 150;

export interface AttendeeDelta {
  delta: number;
  seq: number;
}

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown
  ? Omit<T, K>
  : never;

type NewActivity = DistributiveOmit<EventActivity, 'id' | 'at'>;

export const useEventsStore = defineStore('events', () => {
  const events = ref<Event[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);

  const selectedStatus = ref<EventStatus | 'all'>('all');

  const connectionState = ref<WebSocketConnectionState>('disconnected');

  const activity = ref<EventActivity[]>([]);
  const attendeeDeltas = ref<Record<string, AttendeeDelta>>({});
  const attendeeHistory = ref<AttendeeHistory>({});

  let nextActivityId = 1;
  let nextDeltaSeq = 1;

  const filteredEvents = computed(() => {
    if (selectedStatus.value === 'all') {
      return events.value;
    }

    return events.value.filter(
      (event) => event.status === selectedStatus.value,
    );
  });

  const statusCounts = computed(() => {
    const counts: Record<EventStatus, number> = {
      live: 0,
      upcoming: 0,
      finished: 0,
    };

    for (const event of events.value) {
      counts[event.status] += 1;
    }

    return counts;
  });

  const liveEventsCount = computed(() => statusCounts.value.live);

  const totalAttendees = computed(() =>
    events.value.reduce((sum, event) => sum + event.attendees, 0),
  );

  async function fetchEvents() {
    loading.value = true;
    error.value = null;

    try {
      const historyRequest = getAttendeeHistory().catch(
        (): AttendeeHistory => ({}),
      );

      events.value = await getEvents();
      attendeeHistory.value = await historyRequest;
    } catch (err) {
      error.value =
        err instanceof Error ? err.message : 'Failed to load events';
    } finally {
      loading.value = false;
    }
  }

  function setStatusFilter(status: EventStatus | 'all') {
    selectedStatus.value = status;
  }

  function addActivity(entry: NewActivity) {
    const item: EventActivity = {
      ...entry,
      id: nextActivityId++,
      at: new Date().toISOString(),
    };

    activity.value = [item, ...activity.value].slice(0, MAX_ACTIVITY_ITEMS);
  }

  function setConnectionState(state: WebSocketConnectionState) {
    if (state === connectionState.value) {
      return;
    }

    connectionState.value = state;

    if (state === 'connected' || state === 'reconnecting') {
      addActivity({ kind: 'connection', state });
    }
  }

  function recordAttendeeChange(event: Event, attendees: number) {
    const delta = attendees - event.attendees;

    if (delta === 0) {
      return;
    }

    attendeeDeltas.value = {
      ...attendeeDeltas.value,
      [event.id]: { delta, seq: nextDeltaSeq++ },
    };

    const points = attendeeHistory.value[event.id] ?? [];

    attendeeHistory.value = {
      ...attendeeHistory.value,
      [event.id]: [
        ...points,
        { at: new Date().toISOString(), attendees },
      ].slice(-MAX_HISTORY_POINTS),
    };

    addActivity({
      kind: 'attendees',
      eventId: event.id,
      title: event.title,
      from: event.attendees,
      to: attendees,
    });
  }

  function handleSocketMessage(message: EventSocketMessage) {
    if (message.type === 'event.updated') {
      const updated = message.data;
      const index = events.value.findIndex((event) => event.id === updated.id);

      if (index === -1) {
        events.value.push(updated);
        return;
      }

      const current = events.value[index]!;

      if (current.status !== updated.status) {
        addActivity({
          kind: 'status',
          eventId: updated.id,
          title: updated.title,
          status: updated.status,
        });
      }

      recordAttendeeChange(current, updated.attendees);

      events.value[index] = updated;
    }

    if (message.type === 'event.attendees.updated') {
      const event = events.value.find(
        (event) => event.id === message.data.eventId,
      );

      if (!event) {
        return;
      }

      recordAttendeeChange(event, message.data.attendees);

      event.attendees = message.data.attendees;
    }
  }

  function syncEvent(updated: Event) {
    const index = events.value.findIndex((event) => event.id === updated.id);

    if (index !== -1) {
      events.value[index] = updated;
    }
  }

  return {
    events,
    loading,
    error,
    selectedStatus,
    filteredEvents,
    statusCounts,
    liveEventsCount,
    totalAttendees,
    connectionState,
    activity,
    attendeeDeltas,
    attendeeHistory,
    fetchEvents,
    setStatusFilter,
    handleSocketMessage,
    setConnectionState,
    syncEvent,
  };
});
