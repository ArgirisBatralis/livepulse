<script setup lang="ts">
import { storeToRefs } from 'pinia';

import { DEMO_MODE, WS_URL } from '../config';
import ConnectionStatus from '../../features/events/components/ConnectionStatus.vue';
import { useEventsStore } from '../../features/events/stores/events.store';

const { connectionState } = storeToRefs(useEventsStore());
</script>

<template>
  <header class="app-header">
    <div class="container app-header__inner">
      <RouterLink :to="{ name: 'events' }" class="brand">
        <svg
          width="26"
          height="26"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <polyline points="2 12 6 12 9 4 13 20 16 12 22 12" />
        </svg>
        LivePulse
      </RouterLink>

      <ConnectionStatus
        :state="connectionState"
        :url="DEMO_MODE ? 'in-browser demo' : WS_URL"
      />
    </div>
  </header>
</template>

<style scoped>
.app-header {
  border-bottom: 1px solid var(--color-border);
}

.app-header__inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding-block: 14px;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-size: 18px;
  font-weight: 700;
  letter-spacing: -0.01em;
  color: var(--color-text);
}

.brand svg {
  color: var(--color-live);
}

.brand:hover {
  color: var(--color-text);
}
</style>
