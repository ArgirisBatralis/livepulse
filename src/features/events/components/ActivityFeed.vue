<script setup lang="ts">
import type { WebSocketConnectionState } from '../../../api/websocket-client';
import type { EventActivity } from '../models/event.model';
import { formatClockTime, getEventStatusLabel } from '../utils/event.utils';

defineProps<{
  items: EventActivity[];
  connectionState: WebSocketConnectionState;
}>();
</script>

<template>
  <aside class="activity panel" aria-labelledby="activity-heading">
    <div class="activity__header">
      <h2 id="activity-heading" class="panel-title">Live activity</h2>
      <span v-if="connectionState === 'connected'" class="activity__streaming">
        <span class="activity__dot pulse-dot" aria-hidden="true"></span>
        Streaming
      </span>
    </div>

    <p v-if="items.length === 0" class="activity__empty">
      Waiting for live updates…
    </p>

    <ol v-else class="activity__list" aria-live="polite">
      <li
        v-for="item in items"
        :key="item.id"
        class="activity__item"
        data-testid="activity-item"
      >
        <time class="activity__time mono" :datetime="item.at">{{
          formatClockTime(item.at)
        }}</time>

        <span v-if="item.kind === 'attendees'">
          {{ item.title }}
          <span
            class="mono change"
            :class="item.to >= item.from ? 'change--up' : 'change--down'"
            >{{ item.from }} → {{ item.to }}</span
          >
        </span>

        <span v-else-if="item.kind === 'status'">
          {{ item.title }} is now
          <strong>{{ getEventStatusLabel(item.status) }}</strong>
        </span>

        <span v-else-if="item.state === 'connected'">
          Connected to live updates
        </span>

        <span v-else class="change--warning">
          Connection lost, reconnecting…
        </span>
      </li>
    </ol>
  </aside>
</template>

<style scoped>
.activity {
  flex: 1 1 300px;
  min-width: 0;
  padding: 16px 20px;
}

.activity__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.activity__streaming {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--color-text-muted);
}

.activity__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--color-live);
}

.activity__empty {
  margin-top: 14px;
  padding: 12px 0;
  border-top: 1px solid var(--color-border);
  font-size: 13px;
  color: var(--color-text-muted);
}

.activity__list {
  display: flex;
  flex-direction: column;
  max-height: 420px;
  margin: 14px 0 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;
  font-size: 13px;
}

@keyframes item-in {
  from {
    opacity: 0;
    transform: translateY(-4px);
  }
}

.activity__item {
  display: flex;
  gap: 12px;
  padding: 9px 0;
  border-top: 1px solid var(--color-border);
  animation: item-in 240ms ease-out;
}

.activity__time {
  flex: none;
  color: var(--color-text-muted);
}

.change {
  white-space: nowrap;
}

.change--up {
  color: var(--color-live);
}

.change--down {
  color: var(--color-danger);
}

.change--warning {
  color: var(--color-warning);
}
</style>
