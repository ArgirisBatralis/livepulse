import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';

import ConnectionStatus from './ConnectionStatus.vue';

describe('ConnectionStatus', () => {
  it.each([
    ['connecting', 'Connecting…'],
    ['connected', 'Connected'],
    ['reconnecting', 'Reconnecting…'],
    ['disconnected', 'Offline'],
  ] as const)('shows "%s" as "%s"', (state, label) => {
    const wrapper = mount(ConnectionStatus, { props: { state } });

    expect(wrapper.text()).toContain(`Live connection: ${label}`);
    expect(wrapper.classes()).toContain(`connection--${state}`);
  });

  it('pulses the dot only while connected', () => {
    const connected = mount(ConnectionStatus, {
      props: { state: 'connected' },
    });
    const reconnecting = mount(ConnectionStatus, {
      props: { state: 'reconnecting' },
    });

    expect(connected.find('.connection__dot').classes()).toContain('pulse-dot');
    expect(reconnecting.find('.connection__dot').classes()).not.toContain(
      'pulse-dot',
    );
  });

  it('shows the server URL when given', () => {
    const wrapper = mount(ConnectionStatus, {
      props: { state: 'connected', url: 'ws://localhost:3001' },
    });

    expect(wrapper.text()).toContain('ws://localhost:3001');
  });

  it('announces changes to screen readers', () => {
    const wrapper = mount(ConnectionStatus, {
      props: { state: 'connected' },
    });

    expect(wrapper.attributes('role')).toBe('status');
  });
});
