<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';

import type { Event, EventStatus } from '../models/event.model';
import { getEventById, updateEvent } from '../services/events.service';
import { useEventsStore } from '../stores/events.store';
import AttendeesChart from '../components/AttendeesChart.vue';
import StatusBadge from '../components/StatusBadge.vue';
import { toSeries } from '../utils/chart.utils';
import {
  EVENT_STATUSES,
  formatEventDateLong,
  getEventStatusLabel,
} from '../utils/event.utils';

import { ApiError } from '../../../api/http-client';

const route = useRoute();
const eventsStore = useEventsStore();

const fetchedEvent = ref<Event | null>(null);
const loading = ref(false);
const updating = ref(false);
const loadError = ref<string | null>(null);
const updateError = ref<string | null>(null);

const event = computed<Event | null>(() => {
  const id = fetchedEvent.value?.id;

  if (!id) {
    return null;
  }

  return (
    eventsStore.events.find((candidate) => candidate.id === id) ??
    fetchedEvent.value
  );
});

const trend = computed(() =>
  event.value
    ? toSeries(eventsStore.attendeeHistory[event.value.id] ?? [], {
        attendees: event.value.attendees,
      })
    : [],
);

let latestRequestId = 0;

async function loadEvent(id: string) {
  const requestId = ++latestRequestId;

  loading.value = true;
  loadError.value = null;
  updateError.value = null;
  fetchedEvent.value = null;

  try {
    const result = await getEventById(id);

    if (requestId === latestRequestId) {
      fetchedEvent.value = result;
    }
  } catch (err) {
    if (requestId !== latestRequestId) {
      return;
    }

    if (err instanceof ApiError && err.status === 404) {
      loadError.value = 'Event not found';
    } else {
      loadError.value =
        err instanceof Error ? err.message : 'Failed to load event';
    }
  } finally {
    if (requestId === latestRequestId) {
      loading.value = false;
    }
  }
}

async function changeStatus(status: EventStatus) {
  if (!event.value) {
    return;
  }

  updating.value = true;
  updateError.value = null;

  try {
    const updated = await updateEvent(event.value.id, { status });

    fetchedEvent.value = updated;
    eventsStore.syncEvent(updated);
  } catch (err) {
    updateError.value =
      err instanceof Error ? err.message : 'Failed to update event';
  } finally {
    updating.value = false;
  }
}

onMounted(() => {
  if (eventsStore.events.length === 0) {
    eventsStore.fetchEvents();
  }
});

watch(
  () => route.params.id,
  (id) => {
    if (typeof id === 'string') {
      loadEvent(id);
    }
  },
  { immediate: true },
);
</script>

<template>
  <div class="details-page">
    <RouterLink :to="{ name: 'events' }" class="back-link">
      <span aria-hidden="true">←</span> All events
    </RouterLink>

    <p v-if="loading" class="panel panel-state">Loading event…</p>

    <div
      v-else-if="loadError"
      class="panel panel-state panel-state--error"
      role="alert"
    >
      <p>{{ loadError }}</p>
      <RouterLink :to="{ name: 'events' }" class="button">
        Back to events
      </RouterLink>
    </div>

    <article v-else-if="event" class="details panel">
      <header class="details__header">
        <div>
          <p class="details__category">{{ event.category }}</p>
          <h1 class="details__title">{{ event.title }}</h1>
        </div>
        <StatusBadge :status="event.status" data-testid="event-status" />
      </header>

      <dl class="facts">
        <div class="fact">
          <dt>Location</dt>
          <dd data-testid="event-location">{{ event.location }}</dd>
        </div>
        <div class="fact">
          <dt>Starts</dt>
          <dd class="mono">
            <time :datetime="event.startsAt">{{
              formatEventDateLong(event.startsAt)
            }}</time>
          </dd>
        </div>
        <div class="fact">
          <dt>Ends</dt>
          <dd class="mono">
            <time :datetime="event.endsAt">{{
              formatEventDateLong(event.endsAt)
            }}</time>
          </dd>
        </div>
        <div class="fact">
          <dt>Attendees</dt>
          <dd class="fact__number" data-testid="event-attendees">
            {{ event.attendees }}
          </dd>
        </div>
      </dl>

      <section class="trend" aria-labelledby="trend-heading">
        <h2 id="trend-heading" class="panel-title">Attendees over time</h2>
        <AttendeesChart :series="trend" />
      </section>

      <section class="actions" aria-labelledby="change-status-heading">
        <h2 id="change-status-heading" class="panel-title">Change status</h2>

        <div class="segmented" role="group" aria-label="Event status">
          <button
            v-for="status in EVENT_STATUSES"
            :key="status"
            type="button"
            class="segmented__option"
            :aria-pressed="event.status === status"
            :disabled="updating || event.status === status"
            @click="changeStatus(status)"
          >
            {{ getEventStatusLabel(status) }}
          </button>
        </div>

        <p v-if="updating" class="muted" role="status">Updating event…</p>

        <p v-if="updateError" class="inline-error" role="alert">
          {{ updateError }}
        </p>
      </section>
    </article>
  </div>
</template>

<style scoped>
.details-page {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 20px;
}

.details-page > .panel {
  align-self: stretch;
}

.back-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 32px;
  color: var(--color-text-muted);
  font-size: 13px;
  font-weight: 500;
}

.back-link:hover {
  color: var(--color-text);
}

.details {
  display: flex;
  flex-direction: column;
  gap: 24px;
  padding: 24px;
}

.details__header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.details__category {
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--color-text-muted);
}

.details__title {
  margin-top: 4px;
  font-size: 26px;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.facts {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  margin: 0;
}

.fact {
  flex: 1 1 200px;
  padding: 14px 16px;
  background: var(--color-surface-sunken);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}

.fact dt {
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--color-text-muted);
}

.fact dd {
  margin: 6px 0 0;
  font-size: 15px;
  color: var(--color-text);
}

.fact dd.fact__number {
  font-size: 24px;
  font-weight: 600;
  letter-spacing: -0.02em;
  line-height: 1.2;
}

.trend {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.actions {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
  padding-top: 20px;
  border-top: 1px solid var(--color-border);
}

.inline-error {
  padding: 8px 12px;
  border-radius: var(--radius-md);
  background: var(--color-danger-soft);
  color: var(--color-danger);
}
</style>
