import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';

import ActivityFeed from './ActivityFeed.vue';
import type { EventActivity } from '../models/event.model';

const AT = '2026-08-27T18:42:09Z';

describe('ActivityFeed', () => {
  it('shows a waiting message when there is no activity', () => {
    const wrapper = mount(ActivityFeed, {
      props: { items: [], connectionState: 'connecting' },
    });

    expect(wrapper.text()).toContain('Waiting for live updates…');
  });

  it('renders each kind of activity', () => {
    const items: EventActivity[] = [
      {
        id: 3,
        at: AT,
        kind: 'attendees',
        eventId: 'evt-001',
        title: 'Frontend Architecture Meetup',
        from: 189,
        to: 190,
      },
      {
        id: 2,
        at: AT,
        kind: 'status',
        eventId: 'evt-002',
        title: 'Cloud Engineering Conference',
        status: 'live',
      },
      { id: 1, at: AT, kind: 'connection', state: 'connected' },
    ];

    const wrapper = mount(ActivityFeed, {
      props: { items, connectionState: 'connected' },
    });

    const rows = wrapper.findAll('[data-testid="activity-item"]');

    expect(rows).toHaveLength(3);
    expect(rows[0]!.text()).toContain('Frontend Architecture Meetup');
    expect(rows[0]!.text()).toContain('189 → 190');
    expect(rows[1]!.text()).toContain(
      'Cloud Engineering Conference is now Live',
    );
    expect(rows[2]!.text()).toContain('Connected to live updates');
  });

  it('shows a reconnecting entry', () => {
    const wrapper = mount(ActivityFeed, {
      props: {
        items: [{ id: 1, at: AT, kind: 'connection', state: 'reconnecting' }],
        connectionState: 'reconnecting',
      },
    });

    expect(wrapper.text()).toContain('Connection lost, reconnecting…');
  });

  it('shows "Streaming" only while connected', () => {
    const connected = mount(ActivityFeed, {
      props: { items: [], connectionState: 'connected' },
    });
    const offline = mount(ActivityFeed, {
      props: { items: [], connectionState: 'disconnected' },
    });

    expect(connected.text()).toContain('Streaming');
    expect(offline.text()).not.toContain('Streaming');
  });
});
