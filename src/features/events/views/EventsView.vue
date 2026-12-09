<script setup lang="ts">
import { onMounted } from 'vue';
import { storeToRefs } from 'pinia';

import type { EventStatus } from '../models/event.model';
import { useEventsStore } from '../stores/events.store';
import ActivityFeed from '../components/ActivityFeed.vue';
import EventsTable from '../components/EventsTable.vue';
import StatCard from '../components/StatCard.vue';

const eventsStore = useEventsStore();

const {
  events,
  loading,
  error,
  selectedStatus,
  filteredEvents,
  statusCounts,
  totalAttendees,
  connectionState,
  activity,
  attendeeDeltas,
  attendeeHistory,
} = storeToRefs(eventsStore);

const FILTERS: { value: EventStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'live', label: 'Live' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'finished', label: 'Finished' },
];

function changeStatus(status: EventStatus | 'all') {
  eventsStore.setStatusFilter(status);
}

function retry() {
  eventsStore.fetchEvents();
}

onMounted(() => {
  eventsStore.fetchEvents();
});
</script>

<template>
  <div class="events-page">
    <header>
      <h1 class="page-title">Live Events</h1>
      <p class="page-subtitle">Monitor events and updates in real time.</p>
    </header>

    <section class="stats" aria-label="Summary">
      <StatCard label="Live now" :value="statusCounts.live" tone="live" />
      <StatCard label="Total attendees" :value="totalAttendees" />
      <StatCard
        label="Upcoming"
        :value="statusCounts.upcoming"
        tone="upcoming"
      />
      <StatCard
        label="Finished"
        :value="statusCounts.finished"
        tone="finished"
      />
    </section>

    <div class="layout">
      <section class="events-panel panel" aria-labelledby="events-heading">
        <div class="events-panel__header">
          <h2 id="events-heading" class="panel-title">Events</h2>

          <div class="segmented" role="group" aria-label="Filter by status">
            <button
              v-for="filter in FILTERS"
              :key="filter.value"
              type="button"
              class="segmented__option"
              :aria-pressed="selectedStatus === filter.value"
              @click="changeStatus(filter.value)"
            >
              {{ filter.label }}
            </button>
          </div>
        </div>

        <p v-if="loading && events.length === 0" class="panel-state">
          Loading events…
        </p>

        <div
          v-else-if="error"
          class="panel-state panel-state--error"
          role="alert"
        >
          <p>{{ error }}</p>
          <button type="button" class="button" @click="retry">Try again</button>
        </div>

        <p v-else-if="filteredEvents.length === 0" class="panel-state">
          No events match this filter.
        </p>

        <EventsTable
          v-else
          :events="filteredEvents"
          :attendee-deltas="attendeeDeltas"
          :history="attendeeHistory"
        />
      </section>

      <ActivityFeed :items="activity" :connection-state="connectionState" />
    </div>
  </div>
</template>

<style scoped>
.events-page {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.page-title {
  font-size: 26px;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.page-subtitle {
  margin-top: 6px;
  color: var(--color-text-muted);
}

.stats {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
}

.layout {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 24px;
}

.events-panel {
  flex: 999 1 560px;
  min-width: 0;
}

.events-panel__header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 20px;
}
</style>
