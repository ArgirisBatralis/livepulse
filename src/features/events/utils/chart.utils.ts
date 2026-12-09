import type { AttendeePoint } from '../models/event.model';

export interface NumericPoint {
  t: number;
  v: number;
}

export function niceTicks(min: number, max: number, count = 4): number[] {
  if (min === max) {
    const pad = Math.max(1, Math.abs(min) * 0.05);

    return niceTicks(min - pad, max + pad, count);
  }

  const rawStep = (max - min) / Math.max(1, count - 1);
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const step =
    [1, 2, 5, 10].map((m) => m * magnitude).find((s) => s >= rawStep) ??
    10 * magnitude;

  const ticks: number[] = [];

  for (
    let value = Math.floor(min / step) * step;
    value <= Math.ceil(max / step) * step + step / 2;
    value += step
  ) {
    ticks.push(Math.round(value * 1e6) / 1e6);
  }

  return ticks;
}

export function toSeries(
  points: AttendeePoint[],
  current?: { attendees: number; at?: string },
): NumericPoint[] {
  const series = points
    .map((point) => ({ t: Date.parse(point.at), v: point.attendees }))
    .filter((point) => Number.isFinite(point.t))
    .sort((a, b) => a.t - b.t);

  if (current) {
    const t = current.at ? Date.parse(current.at) : Date.now();
    const last = series.at(-1);

    if (!last || last.v !== current.attendees) {
      series.push({ t: Math.max(t, last?.t ?? t), v: current.attendees });
    }
  }

  return series;
}

export function nearestIndex(series: NumericPoint[], t: number): number {
  let best = 0;

  for (let i = 1; i < series.length; i += 1) {
    if (Math.abs(series[i]!.t - t) < Math.abs(series[best]!.t - t)) {
      best = i;
    }
  }

  return best;
}
