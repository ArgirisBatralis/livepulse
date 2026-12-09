import type {
  AttendeeHistory,
  Event,
  EventSocketMessage,
  EventStatus,
} from '../features/events/models/event.model';

import { ApiError } from '../api/http-client';
import { createSeedEvents } from '../../mock-server/seed.js';
import { STATUSES, createSimulation } from '../../mock-server/simulation.js';

export const DEMO_TICK_MS = 2000;
const WARM_UP_TICKS = 90;

type Listener = (message: EventSocketMessage) => void;

export function createDemoBackend() {
  let clockOffset = -WARM_UP_TICKS * DEMO_TICK_MS;
  const simulation = createSimulation(createSeedEvents(), {
    now: () => Date.now() + clockOffset,
  });

  // Simulate the last few minutes so the charts have history on first load.
  for (let i = 0; i < WARM_UP_TICKS; i++) {
    clockOffset += DEMO_TICK_MS;
    simulation.tick();
  }
  clockOffset = 0;

  const listeners = new Set<Listener>();
  let timer: ReturnType<typeof setInterval> | null = null;

  function broadcast(message: EventSocketMessage) {
    for (const listener of listeners) {
      listener(message);
    }
  }

  return {
    getEvents(): Event[] {
      return simulation.list();
    },

    getEvent(id: string): Event {
      const event = simulation.get(id);

      if (!event) {
        throw new ApiError('Event not found', 404);
      }

      return event;
    },

    getHistory(): AttendeeHistory {
      return simulation.history();
    },

    setStatus(id: string, status?: EventStatus): Event {
      if (!status || !STATUSES.includes(status)) {
        throw new ApiError(`Unknown status: ${status}`, 400);
      }

      const updated = simulation.setStatus(id, status);

      if (!updated) {
        throw new ApiError('Event not found', 404);
      }

      broadcast({ type: 'event.updated', data: updated });

      return updated;
    },

    subscribe(listener: Listener): () => void {
      listeners.add(listener);

      timer ??= setInterval(() => {
        for (const message of simulation.tick()) {
          broadcast(message);
        }
      }, DEMO_TICK_MS);

      return () => {
        listeners.delete(listener);

        if (listeners.size === 0 && timer) {
          clearInterval(timer);
          timer = null;
        }
      };
    },
  };
}

export type DemoBackend = ReturnType<typeof createDemoBackend>;

let instance: DemoBackend | null = null;

export function getDemoBackend(): DemoBackend {
  instance ??= createDemoBackend();

  return instance;
}
