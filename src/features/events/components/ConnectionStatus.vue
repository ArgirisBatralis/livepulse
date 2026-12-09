<script setup lang="ts">
import { computed } from 'vue';

import type { WebSocketConnectionState } from '../../../api/websocket-client';

const props = defineProps<{
  state: WebSocketConnectionState;
  url?: string;
}>();

const LABELS: Record<WebSocketConnectionState, string> = {
  connecting: 'Connecting…',
  connected: 'Connected',
  reconnecting: 'Reconnecting…',
  disconnected: 'Offline',
};

const label = computed(() => LABELS[props.state]);
</script>

<template>
  <div class="connection" :class="`connection--${state}`" role="status">
    <span
      class="connection__dot"
      :class="{ 'pulse-dot': state === 'connected' }"
      aria-hidden="true"
    ></span>
    <span class="connection__label">
      <span class="visually-hidden">Live connection: </span>{{ label }}
    </span>
    <span v-if="url" class="connection__url mono">{{ url }}</span>
  </div>
</template>

<style scoped>
.connection {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-pill);
  font-size: 13px;
  color: var(--color-text-muted);
}

.connection__dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--color-text-muted);
}

.connection--connected .connection__dot {
  background: var(--color-live);
}

.connection--connecting .connection__dot,
.connection--reconnecting .connection__dot {
  background: var(--color-warning);
}

.connection__label {
  color: var(--color-text);
  font-weight: 500;
}

.connection__url {
  font-size: 12px;
}

@media (max-width: 640px) {
  .connection__url {
    display: none;
  }
}
</style>
