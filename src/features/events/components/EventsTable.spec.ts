import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';

import EventsTable from './EventsTable.vue';
import {
  finishedEvent,
  liveEvent,
  upcomingEvent,
} from '../testing/event-fixtures';

const RouterLinkStub = {
  props: ['to'],
  template: '<a><slot /></a>',
};

function mountTable(props: InstanceType<typeof EventsTable>['$props']) {
  return mount(EventsTable, {
    props,
    global: {
      stubs: {
        RouterLink: RouterLinkStub,
      },
    },
  });
}

describe('EventsTable', () => {
  it('renders one row per event with its details', () => {
    const wrapper = mountTable({
      events: [liveEvent, upcomingEvent, finishedEvent],
    });

    const rows = wrapper.findAll('[data-testid="event-row"]');

    expect(rows).toHaveLength(3);

    const first = rows[0]!.text();

    expect(first).toContain('Live');
    expect(first).toContain('Frontend Architecture Meetup');
    expect(first).toContain('Technology');
    expect(first).toContain('Athens');
    expect(first).toContain('27 Aug · 18:30');
    expect(first).toContain('184');
  });

  it('links each title to its details page', () => {
    const wrapper = mountTable({ events: [upcomingEvent] });

    const link = wrapper.findComponent(RouterLinkStub);

    expect(link.props('to')).toEqual({
      name: 'event-details',
      params: { id: 'evt-002' },
    });
  });

  it('highlights live rows', () => {
    const wrapper = mountTable({ events: [liveEvent, finishedEvent] });

    const rows = wrapper.findAll('[data-testid="event-row"]');

    expect(rows[0]!.classes()).toContain('row--live');
    expect(rows[1]!.classes()).not.toContain('row--live');
  });

  it('shows the latest attendee change next to the count', () => {
    const wrapper = mountTable({
      events: [liveEvent, upcomingEvent],
      attendeeDeltas: { 'evt-001': { delta: 3, seq: 1 } },
    });

    const rows = wrapper.findAll('[data-testid="event-row"]');

    expect(rows[0]!.find('.delta').text()).toBe('+3');
    expect(rows[1]!.find('.delta').exists()).toBe(false);
  });

  it('marks a drop in attendees', () => {
    const wrapper = mountTable({
      events: [liveEvent],
      attendeeDeltas: { 'evt-001': { delta: -2, seq: 1 } },
    });

    const delta = wrapper.find('.delta');

    expect(delta.text()).toBe('-2');
    expect(delta.classes()).toContain('delta--down');
  });

  it('draws a trend from the history, ending at the current count', () => {
    const wrapper = mountTable({
      events: [liveEvent, finishedEvent],
      history: {
        'evt-001': [
          { at: '2026-08-27T18:30:00Z', attendees: 170 },
          { at: '2026-08-27T18:30:02Z', attendees: 178 },
        ],
      },
    });

    const sparklines = wrapper.findAll('.sparkline');

    expect(sparklines[0]!.attributes('aria-label')).toBe(
      'Attendees from 170 to 184',
    );
    expect(sparklines[0]!.classes()).not.toContain('sparkline--muted');
    expect(sparklines[1]!.attributes('aria-label')).toBe(
      'Attendees steady at 96',
    );
    expect(sparklines[1]!.classes()).toContain('sparkline--muted');
  });
});
