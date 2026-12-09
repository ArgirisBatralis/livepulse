import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import EventsView from './EventsView.vue';
import { useEventsStore } from '../stores/events.store';
import {
  finishedEvent,
  liveEvent,
  upcomingEvent,
} from '../testing/event-fixtures';

const { getEventsMock } = vi.hoisted(() => ({
  getEventsMock: vi.fn(),
}));

vi.mock('../services/events.service', () => ({
  getEvents: getEventsMock,
  getAttendeeHistory: () => Promise.resolve({}),
}));

function mountEventsView() {
  const pinia = createPinia();

  setActivePinia(pinia);

  return mount(EventsView, {
    global: {
      plugins: [pinia],
      stubs: {
        RouterLink: {
          template: '<a><slot /></a>',
        },
      },
    },
  });
}

function findButton(wrapper: ReturnType<typeof mountEventsView>, text: string) {
  return wrapper.findAll('button').find((button) => button.text() === text);
}

function statValue(wrapper: ReturnType<typeof mountEventsView>, label: string) {
  const stat = wrapper
    .findAll('.stat')
    .find((candidate) => candidate.find('.stat__label').text() === label);

  return stat?.find('.stat__value').text();
}

describe('EventsView', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads and renders events with summary stats', async () => {
    getEventsMock.mockResolvedValue([liveEvent, upcomingEvent, finishedEvent]);

    const wrapper = mountEventsView();

    await flushPromises();

    expect(wrapper.text()).toContain('Frontend Architecture Meetup');
    expect(wrapper.text()).toContain('Cloud Engineering Conference');
    expect(wrapper.text()).toContain('Product Design Workshop');

    expect(statValue(wrapper, 'Live now')).toBe('1');
    expect(statValue(wrapper, 'Total attendees')).toBe('600');
    expect(statValue(wrapper, 'Upcoming')).toBe('1');
    expect(statValue(wrapper, 'Finished')).toBe('1');
  });

  it('filters events by status and marks the active filter', async () => {
    getEventsMock.mockResolvedValue([liveEvent, upcomingEvent]);

    const wrapper = mountEventsView();

    await flushPromises();

    const liveButton = findButton(wrapper, 'Live');

    expect(liveButton).toBeDefined();
    expect(findButton(wrapper, 'All')!.attributes('aria-pressed')).toBe('true');

    await liveButton!.trigger('click');

    expect(liveButton!.attributes('aria-pressed')).toBe('true');
    expect(wrapper.text()).toContain('Frontend Architecture Meetup');
    expect(wrapper.text()).not.toContain('Cloud Engineering Conference');
  });

  it('shows an empty state when no event matches the filter', async () => {
    getEventsMock.mockResolvedValue([upcomingEvent]);

    const wrapper = mountEventsView();

    await flushPromises();

    await findButton(wrapper, 'Finished')!.trigger('click');

    expect(wrapper.text()).toContain('No events match this filter.');
  });

  it('renders an error and retries on request', async () => {
    getEventsMock.mockRejectedValueOnce(new Error('Failed to load events'));
    getEventsMock.mockResolvedValueOnce([liveEvent]);

    const wrapper = mountEventsView();

    await flushPromises();

    expect(wrapper.find('[role="alert"]').text()).toContain(
      'Failed to load events',
    );

    await findButton(wrapper, 'Try again')!.trigger('click');
    await flushPromises();

    expect(getEventsMock).toHaveBeenCalledTimes(2);
    expect(wrapper.find('[role="alert"]').exists()).toBe(false);
    expect(wrapper.text()).toContain('Frontend Architecture Meetup');
  });

  it('shows live activity from the store', async () => {
    getEventsMock.mockResolvedValue([liveEvent]);

    const wrapper = mountEventsView();

    await flushPromises();

    expect(wrapper.text()).toContain('Waiting for live updates…');

    useEventsStore().handleSocketMessage({
      type: 'event.attendees.updated',
      data: { eventId: 'evt-001', attendees: 185 },
    });

    await flushPromises();

    expect(wrapper.text()).toContain('184 → 185');
    expect(wrapper.find('.delta').text()).toBe('+1');
  });
});
