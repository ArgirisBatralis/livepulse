import type { EventStatus } from '../models/event.model';

export const EVENT_STATUSES: readonly EventStatus[] = [
  'upcoming',
  'live',
  'finished',
];

export function getEventStatusLabel(status: EventStatus): string {
  switch (status) {
    case 'live':
      return 'Live';
    case 'upcoming':
      return 'Upcoming';
    case 'finished':
      return 'Finished';
  }
}

const utcDateParts = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'UTC',
});

const localTime = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

function getUtcParts(iso: string) {
  const date = new Date(iso);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  const parts = Object.fromEntries(
    utcDateParts.formatToParts(date).map((part) => [part.type, part.value]),
  );

  return {
    weekday: parts.weekday,
    day: parts.day,
    month: parts.month,
    year: parts.year,
    time: `${parts.hour}:${parts.minute}`,
  };
}

export function formatEventDate(iso: string): string {
  const parts = getUtcParts(iso);

  return parts ? `${parts.day} ${parts.month} · ${parts.time}` : iso;
}

export function formatEventDateLong(iso: string): string {
  const parts = getUtcParts(iso);

  return parts
    ? `${parts.weekday}, ${parts.day} ${parts.month} ${parts.year} · ${parts.time} UTC`
    : iso;
}

export function formatClockTime(iso: string): string {
  const date = new Date(iso);

  return Number.isNaN(date.getTime()) ? '' : localTime.format(date);
}
