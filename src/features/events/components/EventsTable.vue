<script setup lang="ts">
import type { AttendeeHistory, Event } from '../models/event.model';
import type { AttendeeDelta } from '../stores/events.store';
import { toSeries } from '../utils/chart.utils';
import { formatEventDate } from '../utils/event.utils';
import AttendeeSparkline from './AttendeeSparkline.vue';
import StatusBadge from './StatusBadge.vue';

const SPARKLINE_POINTS = 30;

const props = withDefaults(
  defineProps<{
    events: Event[];
    attendeeDeltas?: Record<string, AttendeeDelta>;
    history?: AttendeeHistory;
  }>(),
  {
    attendeeDeltas: () => ({}),
    history: () => ({}),
  },
);

function trendFor(event: Event) {
  return toSeries(props.history[event.id] ?? [], {
    attendees: event.attendees,
  }).slice(-SPARKLINE_POINTS);
}

function formatDelta(delta: number): string {
  return delta > 0 ? `+${delta}` : `${delta}`;
}
</script>

<template>
  <div class="table-scroll">
    <table class="events-table">
      <caption class="visually-hidden">
        Events
      </caption>
      <thead>
        <tr>
          <th scope="col" class="col-status">Status</th>
          <th scope="col">Event</th>
          <th scope="col">Location</th>
          <th scope="col">Starts (UTC)</th>
          <th scope="col" class="col-trend">Trend</th>
          <th scope="col" class="col-attendees">Attendees</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="event in events"
          :key="event.id"
          :class="{ 'row--live': event.status === 'live' }"
          data-testid="event-row"
        >
          <td class="col-status">
            <StatusBadge :status="event.status" />
          </td>
          <td class="col-event">
            <RouterLink
              class="event-link"
              :to="{ name: 'event-details', params: { id: event.id } }"
            >
              {{ event.title }}
            </RouterLink>
            <div class="event-category">{{ event.category }}</div>
          </td>
          <td class="secondary col-location">{{ event.location }}</td>
          <td class="secondary mono date col-date">
            <time :datetime="event.startsAt">{{
              formatEventDate(event.startsAt)
            }}</time>
          </td>
          <td class="col-trend">
            <AttendeeSparkline
              :series="trendFor(event)"
              :muted="event.status !== 'live'"
            />
          </td>
          <td class="col-attendees mono">
            {{ event.attendees }}
            <span
              v-if="attendeeDeltas[event.id]"
              :key="attendeeDeltas[event.id]!.seq"
              class="delta"
              :class="{ 'delta--down': attendeeDeltas[event.id]!.delta < 0 }"
              aria-hidden="true"
              >{{ formatDelta(attendeeDeltas[event.id]!.delta) }}</span
            >
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.table-scroll {
  overflow-x: auto;
}

.events-table {
  width: 100%;
  min-width: 720px;
  border-collapse: collapse;
  font-size: 14px;
}

th {
  padding: 10px 12px;
  text-align: left;
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--color-text-muted);
}

td {
  padding: 14px 12px;
  border-top: 1px solid var(--color-border);
  vertical-align: middle;
}

th:first-child,
td:first-child {
  padding-left: 20px;
}

th:last-child,
td:last-child {
  padding-right: 20px;
}

.col-trend {
  width: 96px;
}

.col-attendees {
  text-align: right;
  white-space: nowrap;
}

td.col-attendees {
  font-weight: 600;
}

.row--live {
  background: var(--color-live-row);
}

tbody tr {
  transition: background-color 120ms ease;
}

tbody tr:hover {
  background: rgb(255 255 255 / 2%);
}

.event-link {
  font-weight: 600;
}

.event-category {
  margin-top: 2px;
  font-size: 12px;
  color: var(--color-text-muted);
}

.secondary {
  color: var(--color-text-secondary);
}

.date {
  font-size: 13px;
  white-space: nowrap;
}

/* Each update re-keys the span, which restarts the animation. */
@keyframes delta-fade {
  0% {
    opacity: 0;
    transform: translateY(4px);
  }

  15% {
    opacity: 1;
    transform: none;
  }

  70% {
    opacity: 1;
  }

  100% {
    opacity: 0;
  }
}

.delta {
  display: inline-block;
  margin-left: 4px;
  font-size: 12px;
  font-weight: 400;
  color: var(--color-live);
  animation: delta-fade 2.8s ease-out forwards;
}

.delta--down {
  color: var(--color-danger);
}

@media (max-width: 640px) {
  .events-table {
    min-width: 0;
  }

  thead {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
  }

  tbody tr {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-areas:
      'status attendees'
      'event event'
      'location date';
    gap: 8px 12px;
    padding: 14px 16px;
    border-top: 1px solid var(--color-border);
  }

  td,
  td:first-child,
  td:last-child {
    display: block;
    padding: 0;
    border: 0;
  }

  .col-trend {
    display: none;
  }

  .col-status {
    grid-area: status;
  }

  .col-attendees {
    grid-area: attendees;
  }

  .col-event {
    grid-area: event;
  }

  .col-location {
    grid-area: location;
    font-size: 13px;
  }

  .col-date {
    grid-area: date;
    text-align: right;
  }
}
</style>
