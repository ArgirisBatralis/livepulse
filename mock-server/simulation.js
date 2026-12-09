export const STATUSES = ['upcoming', 'live', 'finished'];
export const HISTORY_LIMIT = 150;

export function phaseAt(event, now) {
  if (now < Date.parse(event.startsAt)) {
    return 'upcoming';
  }

  if (now < Date.parse(event.endsAt)) {
    return 'live';
  }

  return 'finished';
}

export function attendeeDelta(status, random = Math.random) {
  if (status === 'live') {
    return Math.floor(random() * 8) - 2;
  }

  if (status === 'upcoming') {
    return random() < 0.25 ? 1 : 0;
  }

  return 0;
}

export function createSimulation(
  seedEvents,
  { now = Date.now, random = Math.random } = {},
) {
  const events = new Map();
  const phases = new Map();
  const history = new Map();

  const timestamp = () => new Date(now()).toISOString();

  for (const seed of seedEvents) {
    const phase = phaseAt(seed, now());

    events.set(seed.id, { ...seed, status: phase });
    phases.set(seed.id, phase);
    history.set(seed.id, [{ at: timestamp(), attendees: seed.attendees }]);
  }

  function recordAttendees(event) {
    const points = history.get(event.id);

    points.push({ at: timestamp(), attendees: event.attendees });

    if (points.length > HISTORY_LIMIT) {
      points.splice(0, points.length - HISTORY_LIMIT);
    }
  }

  return {
    list() {
      return [...events.values()].map((event) => ({ ...event }));
    },

    get(id) {
      const event = events.get(id);

      return event ? { ...event } : null;
    },

    history() {
      return Object.fromEntries(
        [...history].map(([id, points]) => [id, points.map((p) => ({ ...p }))]),
      );
    },

    setStatus(id, status) {
      const event = events.get(id);

      if (!event) {
        return null;
      }

      event.status = status;

      return { ...event };
    },

    tick() {
      const messages = [];
      const current = now();

      for (const event of events.values()) {
        const phase = phaseAt(event, current);

        // Manual status changes hold until the next start or end time.
        if (phase !== phases.get(event.id)) {
          phases.set(event.id, phase);

          if (event.status !== phase) {
            event.status = phase;
            messages.push({ type: 'event.updated', data: { ...event } });
          }
        }

        const next = Math.max(
          0,
          event.attendees + attendeeDelta(event.status, random),
        );

        if (next !== event.attendees) {
          event.attendees = next;
          recordAttendees(event);
          messages.push({
            type: 'event.attendees.updated',
            data: { eventId: event.id, attendees: next },
          });
        }
      }

      return messages;
    },
  };
}
