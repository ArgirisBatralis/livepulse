<script setup lang="ts">
import { computed } from 'vue';

import type { EventStatus } from '../models/event.model';
import { getEventStatusLabel } from '../utils/event.utils';

const props = defineProps<{
  status: EventStatus;
}>();

const label = computed(() => getEventStatusLabel(props.status));
</script>

<template>
  <span class="badge" :class="`badge--${status}`">
    <span
      v-if="status === 'live'"
      class="badge__dot pulse-dot"
      aria-hidden="true"
    ></span>
    {{ label }}
  </span>
</template>

<style scoped>
.badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 9px;
  border-radius: var(--radius-pill);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  white-space: nowrap;
}

.badge--live {
  background: var(--color-live-soft);
  color: var(--color-live);
}

.badge--upcoming {
  background: var(--color-upcoming-soft);
  color: var(--color-upcoming);
}

.badge--finished {
  background: var(--color-finished-soft);
  color: var(--color-finished);
}

.badge__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentcolor;
}
</style>
