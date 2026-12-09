<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue';

import {
  nearestIndex,
  niceTicks,
  type NumericPoint,
} from '../utils/chart.utils';
import { formatClockTime } from '../utils/event.utils';

const props = defineProps<{
  series: NumericPoint[];
}>();

const VIEW_WIDTH = 600;
const VIEW_HEIGHT = 200;

const plot = useTemplateRef<HTMLDivElement>('plot');
const activeIndex = ref<number | null>(null);

const points = computed<NumericPoint[]>(() => {
  if (props.series.length === 1) {
    const only = props.series[0]!;

    return [only, { t: only.t + 1, v: only.v }];
  }

  return props.series;
});

const scale = computed(() => {
  const values = points.value.map((point) => point.v);
  const ticks = niceTicks(Math.min(...values), Math.max(...values));
  const yMin = ticks[0]!;
  const yMax = ticks.at(-1)!;
  const tMin = points.value[0]!.t;
  const tMax = points.value.at(-1)!.t;

  return {
    ticks,
    x: (t: number) => ((t - tMin) / (tMax - tMin || 1)) * VIEW_WIDTH,
    y: (v: number) => VIEW_HEIGHT - ((v - yMin) / (yMax - yMin)) * VIEW_HEIGHT,
    tMin,
    tMax,
  };
});

const paths = computed(() => {
  const { x, y } = scale.value;
  const line = points.value
    .map(
      (p, i) =>
        `${i === 0 ? 'M' : 'L'}${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`,
    )
    .join(' ');

  return {
    line,
    area: `${line} L${VIEW_WIDTH},${VIEW_HEIGHT} L0,${VIEW_HEIGHT} Z`,
  };
});

function toPercent(point: NumericPoint) {
  return {
    left: `${(scale.value.x(point.t) / VIEW_WIDTH) * 100}%`,
    top: `${(scale.value.y(point.v) / VIEW_HEIGHT) * 100}%`,
  };
}

const yTicks = computed(() =>
  scale.value.ticks.map((value) => ({
    value,
    top: `${(scale.value.y(value) / VIEW_HEIGHT) * 100}%`,
  })),
);

const last = computed(() => props.series.at(-1)!);

const active = computed(() => {
  if (activeIndex.value === null) {
    return null;
  }

  const point = props.series[activeIndex.value];

  if (!point) {
    return null;
  }

  const position = toPercent(point);
  const ratio = scale.value.x(point.t) / VIEW_WIDTH;

  return {
    point,
    position,
    alignRight: ratio > 0.65,
    time: formatClockTime(new Date(point.t).toISOString()),
  };
});

const rangeLabel = computed(() => {
  const first = props.series[0];

  if (!first) {
    return '';
  }

  return `${formatClockTime(new Date(first.t).toISOString())} – ${formatClockTime(
    new Date(last.value.t).toISOString(),
  )}`;
});

const summary = computed(() => {
  const first = props.series[0]?.v;

  return `Attendees over time, from ${first} to ${last.value.v}, between ${rangeLabel.value}.`;
});

function onPointerMove(event: PointerEvent) {
  const rect = plot.value?.getBoundingClientRect();

  if (!rect || rect.width === 0) {
    return;
  }

  const ratio = Math.min(
    1,
    Math.max(0, (event.clientX - rect.left) / rect.width),
  );
  const t = scale.value.tMin + ratio * (scale.value.tMax - scale.value.tMin);

  activeIndex.value = nearestIndex(props.series, t);
}

function onKeyDown(event: KeyboardEvent) {
  const lastIndex = props.series.length - 1;
  const current = activeIndex.value ?? lastIndex;

  const next: Record<string, number | null> = {
    ArrowLeft: Math.max(0, current - 1),
    ArrowRight: Math.min(lastIndex, current + 1),
    Home: 0,
    End: lastIndex,
    Escape: null,
  };

  if (event.key in next) {
    event.preventDefault();
    activeIndex.value = next[event.key]!;
  }
}

function clearActive() {
  activeIndex.value = null;
}
</script>

<template>
  <figure class="chart">
    <div class="chart__body">
      <div class="chart__y-axis" aria-hidden="true">
        <span
          v-for="tick in yTicks"
          :key="tick.value"
          class="chart__y-tick mono"
          :style="{ top: tick.top }"
          >{{ tick.value.toLocaleString('en-GB') }}</span
        >
      </div>

      <div
        ref="plot"
        class="chart__plot"
        tabindex="0"
        role="img"
        :aria-label="summary"
        @pointermove="onPointerMove"
        @pointerleave="clearActive"
        @keydown="onKeyDown"
        @blur="clearActive"
      >
        <svg
          class="chart__svg"
          :viewBox="`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <line
            v-for="tick in scale.ticks"
            :key="tick"
            class="chart__grid"
            x1="0"
            :x2="VIEW_WIDTH"
            :y1="scale.y(tick)"
            :y2="scale.y(tick)"
            vector-effect="non-scaling-stroke"
          />
          <path class="chart__area" :d="paths.area" />
          <path
            class="chart__line"
            :d="paths.line"
            vector-effect="non-scaling-stroke"
          />
        </svg>

        <span
          class="chart__dot"
          :style="toPercent(last)"
          aria-hidden="true"
        ></span>
        <span
          class="chart__end-label mono"
          :style="{ top: toPercent(last).top }"
          aria-hidden="true"
          >{{ last.v }}</span
        >

        <template v-if="active">
          <span
            class="chart__crosshair"
            :style="{ left: active.position.left }"
            aria-hidden="true"
          ></span>
          <span
            class="chart__dot chart__dot--active"
            :style="active.position"
            aria-hidden="true"
          ></span>
          <div
            class="chart__tooltip"
            :class="{ 'chart__tooltip--right': active.alignRight }"
            :style="{ left: active.position.left }"
            role="status"
          >
            <strong class="mono">{{ active.point.v }}</strong>
            <span>attendees at {{ active.time }}</span>
          </div>
        </template>
      </div>
    </div>

    <figcaption class="chart__x-axis mono">
      <span>{{ formatClockTime(new Date(scale.tMin).toISOString()) }}</span>
      <span>{{ formatClockTime(new Date(last.t).toISOString()) }}</span>
    </figcaption>

    <details class="chart__table">
      <summary>Show data table</summary>
      <div class="chart__table-scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">Time</th>
              <th scope="col">Attendees</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(point, index) in [...series].reverse()" :key="index">
              <td class="mono">
                {{ formatClockTime(new Date(point.t).toISOString()) }}
              </td>
              <td class="mono">{{ point.v }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </details>
  </figure>
</template>

<style scoped>
.chart {
  margin: 0;
}

.chart__body {
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr);
  gap: 8px;
  padding-block: 8px;
}

.chart__y-axis {
  position: relative;
}

.chart__y-tick {
  position: absolute;
  right: 0;
  transform: translateY(-50%);
  font-size: 11px;
  color: var(--color-text-muted);
}

.chart__plot {
  position: relative;
  height: 200px;
  margin-right: 40px;
  cursor: crosshair;
  touch-action: pan-y;
}

.chart__plot:focus-visible {
  outline-offset: 6px;
}

.chart__svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
}

.chart__grid {
  stroke: var(--color-grid);
  stroke-width: 1;
}

.chart__area {
  fill: var(--color-chart-wash);
}

.chart__line {
  fill: none;
  stroke: var(--color-chart);
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.chart__dot {
  position: absolute;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--color-chart);
  box-shadow: 0 0 0 2px var(--color-surface);
  transform: translate(-50%, -50%);
  pointer-events: none;
}

.chart__end-label {
  position: absolute;
  left: calc(100% + 10px);
  transform: translateY(-50%);
  font-size: 13px;
  font-weight: 600;
  color: var(--color-text);
}

.chart__crosshair {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 1px;
  background: var(--color-text-muted);
  pointer-events: none;
}

.chart__tooltip {
  position: absolute;
  top: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 8px 10px;
  margin-left: 10px;
  background: var(--color-surface-raised);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: 12px;
  color: var(--color-text-muted);
  white-space: nowrap;
  pointer-events: none;
}

.chart__tooltip strong {
  font-size: 15px;
  color: var(--color-text);
}

.chart__tooltip--right {
  margin-left: 0;
  transform: translateX(calc(-100% - 10px));
}

.chart__x-axis {
  display: flex;
  justify-content: space-between;
  margin: 4px 40px 0 52px;
  font-size: 11px;
  color: var(--color-text-muted);
}

.chart__table {
  margin-top: 12px;
  font-size: 13px;
}

.chart__table summary {
  width: fit-content;
  color: var(--color-text-muted);
  cursor: pointer;
}

.chart__table summary:hover {
  color: var(--color-text);
}

.chart__table-scroll {
  max-height: 220px;
  margin-top: 8px;
  overflow-y: auto;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}

.chart__table table {
  width: 100%;
  border-collapse: collapse;
}

.chart__table th,
.chart__table td {
  padding: 6px 12px;
  text-align: left;
  border-top: 1px solid var(--color-border);
}

.chart__table th {
  position: sticky;
  top: 0;
  border-top: 0;
  background: var(--color-surface);
  font-size: 12px;
  font-weight: 500;
  color: var(--color-text-muted);
}
</style>
