import {
  WebSocketClient,
  type WebSocketConnectionState,
} from '../../../api/websocket-client';

import type { EventSocketMessage } from '../models/event.model';

import { DEMO_MODE, WS_URL } from '../../../app/config';
import { getDemoBackend } from '../../../demo/demo-backend';

export interface EventsLiveClient {
  connect(): void;
  disconnect(): void;
}

function createDemoLiveClient(
  onMessage: (message: EventSocketMessage) => void,
  onStateChange: (state: WebSocketConnectionState) => void,
): EventsLiveClient {
  let unsubscribe: (() => void) | null = null;

  return {
    connect() {
      unsubscribe ??= getDemoBackend().subscribe(onMessage);
      onStateChange('connected');
    },

    disconnect() {
      unsubscribe?.();
      unsubscribe = null;
      onStateChange('disconnected');
    },
  };
}

export function createEventsLiveClient(
  onMessage: (message: EventSocketMessage) => void,
  onStateChange: (state: WebSocketConnectionState) => void,
): EventsLiveClient {
  if (DEMO_MODE) {
    return createDemoLiveClient(onMessage, onStateChange);
  }

  return new WebSocketClient<EventSocketMessage>(WS_URL, onMessage, {
    reconnect: true,
    maxReconnectDelay: 30_000,
    onStateChange,
  });
}
