import { afterEach, describe, expect, it, vi } from 'vitest';

import { DEMO_TICK_MS } from '../../../demo/demo-backend';
import { createEventsLiveClient } from './events-live.service';

vi.mock('../../../app/config', () => ({
  DEMO_MODE: true,
  WS_URL: 'ws://unused',
}));

describe('createEventsLiveClient in demo mode', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('streams simulated updates without opening a WebSocket', () => {
    vi.useFakeTimers();
    const socketSpy = vi.spyOn(globalThis, 'WebSocket');
    const onMessage = vi.fn();
    const onStateChange = vi.fn();

    const client = createEventsLiveClient(onMessage, onStateChange);
    client.connect();
    vi.advanceTimersByTime(DEMO_TICK_MS * 5);

    expect(onStateChange).toHaveBeenLastCalledWith('connected');
    expect(onMessage).toHaveBeenCalled();
    expect(socketSpy).not.toHaveBeenCalled();

    client.disconnect();
    onMessage.mockClear();
    vi.advanceTimersByTime(DEMO_TICK_MS * 5);

    expect(onStateChange).toHaveBeenLastCalledWith('disconnected');
    expect(onMessage).not.toHaveBeenCalled();
  });
});
