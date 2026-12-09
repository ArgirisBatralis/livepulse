import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  WebSocketClient,
  type WebSocketConnectionState,
} from './websocket-client';

class MockWebSocket {
  static OPEN = 1;
  static CONNECTING = 0;

  readyState = MockWebSocket.CONNECTING;

  onopen: (() => void) | null = null;
  onmessage: ((event: MessageEvent) => void) | null = null;
  onclose: (() => void) | null = null;
  onerror: ((event: Event) => void) | null = null;

  close = vi.fn();

  readonly url: string;

  constructor(url: string) {
    this.url = url;
  }

  triggerOpen() {
    this.readyState = MockWebSocket.OPEN;
    this.onopen?.();
  }

  triggerMessage(data: unknown) {
    this.onmessage?.(
      new MessageEvent('message', {
        data: JSON.stringify(data),
      }),
    );
  }

  triggerClose() {
    this.readyState = 3;
    this.onclose?.();
  }
}

describe('WebSocketClient', () => {
  let sockets: MockWebSocket[];

  beforeEach(() => {
    sockets = [];

    vi.useFakeTimers();

    vi.stubGlobal(
      'WebSocket',
      class extends MockWebSocket {
        constructor(url: string) {
          super(url);
          sockets.push(this);
        }
      },
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('connects and reports connected state', () => {
    const states: WebSocketConnectionState[] = [];

    const client = new WebSocketClient('ws://localhost:3001', vi.fn(), {
      onStateChange: (state) => {
        states.push(state);
      },
    });

    client.connect();

    expect(states).toContain('connecting');

    sockets[0]?.triggerOpen();

    expect(states).toContain('connected');
  });

  it('forwards parsed messages to the handler', () => {
    const onMessage = vi.fn();

    const client = new WebSocketClient('ws://localhost:3001', onMessage);

    client.connect();

    const socket = sockets[0];

    socket?.triggerOpen();

    socket?.triggerMessage({
      type: 'event.attendees.updated',
      data: {
        eventId: 'evt-001',
        attendees: 200,
      },
    });

    expect(onMessage).toHaveBeenCalledWith({
      type: 'event.attendees.updated',
      data: {
        eventId: 'evt-001',
        attendees: 200,
      },
    });
  });

  it('reconnects with exponential backoff after disconnect', () => {
    const states: WebSocketConnectionState[] = [];

    const client = new WebSocketClient('ws://localhost:3001', vi.fn(), {
      reconnect: true,
      maxReconnectDelay: 30_000,
      onStateChange: (state) => {
        states.push(state);
      },
    });

    client.connect();

    sockets[0]?.triggerOpen();
    sockets[0]?.triggerClose();

    expect(states).toContain('reconnecting');

    expect(sockets).toHaveLength(1);

    vi.advanceTimersByTime(999);

    expect(sockets).toHaveLength(1);

    vi.advanceTimersByTime(1);

    expect(sockets).toHaveLength(2);

    sockets[1]?.triggerClose();

    vi.advanceTimersByTime(1999);

    expect(sockets).toHaveLength(2);

    vi.advanceTimersByTime(1);

    expect(sockets).toHaveLength(3);
  });

  it('does not reconnect after manual disconnect', () => {
    const client = new WebSocketClient('ws://localhost:3001', vi.fn(), {
      reconnect: true,
    });

    client.connect();

    sockets[0]?.triggerOpen();

    client.disconnect();

    vi.advanceTimersByTime(30_000);

    expect(sockets).toHaveLength(1);
  });

  it('ignores a late close from a socket replaced by a reconnect', () => {
    const states: WebSocketConnectionState[] = [];

    const client = new WebSocketClient('ws://localhost:3001', vi.fn(), {
      reconnect: true,
      onStateChange: (state) => {
        states.push(state);
      },
    });

    client.connect();
    sockets[0]?.triggerOpen();

    client.disconnect();
    client.connect();
    sockets[1]?.triggerOpen();

    sockets[0]?.triggerClose();

    vi.advanceTimersByTime(30_000);

    expect(sockets).toHaveLength(2);
    expect(states.at(-1)).toBe('connected');
  });

  it('does not open an extra socket when connect is called while reconnecting', () => {
    const client = new WebSocketClient('ws://localhost:3001', vi.fn(), {
      reconnect: true,
    });

    client.connect();
    sockets[0]?.triggerOpen();
    sockets[0]?.triggerClose();

    client.connect();

    vi.advanceTimersByTime(1000);

    expect(sockets).toHaveLength(2);
  });

  it('ignores messages from a disconnected socket', () => {
    const onMessage = vi.fn();

    const client = new WebSocketClient('ws://localhost:3001', onMessage);

    client.connect();
    sockets[0]?.triggerOpen();
    client.disconnect();

    sockets[0]?.triggerMessage({ type: 'late' });

    expect(onMessage).not.toHaveBeenCalled();
  });
});
