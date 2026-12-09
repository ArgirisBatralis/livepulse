import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { defineComponent } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { WebSocketConnectionState } from '../../../api/websocket-client';
import type { EventSocketMessage } from '../models/event.model';
import { useEventsStore } from '../stores/events.store';
import { liveEvent } from '../testing/event-fixtures';
import { useEventsLiveConnection } from './use-events-live-connection';

const live = vi.hoisted(() => ({
  connect: vi.fn(),
  disconnect: vi.fn(),
  onMessage: null as ((message: EventSocketMessage) => void) | null,
  onStateChange: null as ((state: WebSocketConnectionState) => void) | null,
}));

vi.mock('../services/events-live.service', () => ({
  createEventsLiveClient: (
    onMessage: (message: EventSocketMessage) => void,
    onStateChange: (state: WebSocketConnectionState) => void,
  ) => {
    live.onMessage = onMessage;
    live.onStateChange = onStateChange;

    return { connect: live.connect, disconnect: live.disconnect };
  },
}));

const Host = defineComponent({
  setup() {
    useEventsLiveConnection();

    return () => null;
  },
});

describe('useEventsLiveConnection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setActivePinia(createPinia());
  });

  it('connects on mount and disconnects on unmount', () => {
    const wrapper = mount(Host);

    expect(live.connect).toHaveBeenCalledOnce();
    expect(live.disconnect).not.toHaveBeenCalled();

    wrapper.unmount();

    expect(live.disconnect).toHaveBeenCalledOnce();
  });

  it('feeds connection state and messages into the store', () => {
    mount(Host);

    const store = useEventsStore();

    store.events = [{ ...liveEvent }];

    live.onStateChange?.('connected');
    live.onMessage?.({
      type: 'event.attendees.updated',
      data: { eventId: 'evt-001', attendees: 190 },
    });

    expect(store.connectionState).toBe('connected');
    expect(store.events[0]?.attendees).toBe(190);
  });
});
