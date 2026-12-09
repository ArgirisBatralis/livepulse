<script setup lang="ts">
import { computed } from 'vue';

import type { NumericPoint } from '../utils/chart.utils';

const props = withDefaults(
  defineProps<{
    series: NumericPoint[];
    muted?: boolean;
  }>(),
  {
    muted: false,
  },
);

const WIDTH = 96;
const HEIGHT = 28;
const PAD = 5;

const plotted = computed(() => {
  const values = props.series.map((point) => point.v);

  if (values.length === 0) {
    return null;
  }

  const points = values.length === 1 ? [values[0]!, values[0]!] : values;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;

  const coords = points.map((value, index) => ({
    x: PAD + (index / (points.length - 1)) * (WIDTH - PAD * 2),
    y:
      max === min
        ? HEIGHT / 2
        : PAD + (1 - (value - min) / range) * (HEIGHT - PAD * 2),
  }));

  return {
    line: coords.map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' '),
    end: coords.at(-1)!,
  };
});

const label = computed(() => {
  const first = props.series[0]?.v;
  const last = props.series.at(-1)?.v;

  if (first === undefined || last === undefined) {
    return 'No attendee trend yet';
  }

  return first === last
    ? `Attendees steady at ${last}`
    : `Attendees from ${first} to ${last}`;
});
</script>

<template>
  <svg
    class="sparkline"
    :class="{ 'sparkline--muted': muted }"
    :width="WIDTH"
    :height="HEIGHT"
    :viewBox="`0 0 ${WIDTH} ${HEIGHT}`"
    role="img"
    :aria-label="label"
  >
    <template v-if="plotted">
      <polyline class="sparkline__line" :points="plotted.line" />
      <circle
        class="sparkline__dot"
        :cx="plotted.end.x"
        :cy="plotted.end.y"
        r="3"
      />
    </template>
  </svg>
</template>

<style scoped>
.sparkline {
  display: block;
  overflow: visible;
  color: var(--color-chart);
}

.sparkline--muted {
  color: var(--color-chart-muted);
}

.sparkline__line {
  fill: none;
  stroke: currentcolor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.sparkline__dot {
  fill: currentcolor;
  stroke: var(--color-surface);
  stroke-width: 2;
}
</style>
