import {
  WebSocketClient,
  type WebSocketConnectionState,
} from '../../../api/websocket-client';

import type { EventSocketMessage } from '../models/event.model';

import { WS_URL } from '../../../app/config';

export function createEventsLiveClient(
  onMessage: (message: EventSocketMessage) => void,
  onStateChange: (state: WebSocketConnectionState) => void,
) {
  return new WebSocketClient<EventSocketMessage>(WS_URL, onMessage, {
    reconnect: true,
    maxReconnectDelay: 30_000,
    onStateChange,
  });
}
