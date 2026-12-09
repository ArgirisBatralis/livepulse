import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { createMemoryHistory, createRouter, type Router } from 'vue-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import EventDetailsView from './EventDetailsView.vue';
import { ApiError } from '../../../api/http-client';
import { useEventsStore } from '../stores/events.store';
import { liveEvent, upcomingEvent } from '../testing/event-fixtures';

const { getEventByIdMock, updateEventMock, getEventsMock, getHistoryMock } =
  vi.hoisted(() => ({
    getEventByIdMock: vi.fn(),
    updateEventMock: vi.fn(),
    getEventsMock: vi.fn(),
    getHistoryMock: vi.fn(),
  }));

vi.mock('../services/events.service', () => ({
  getEventById: getEventByIdMock,
  updateEvent: updateEventMock,
  getEvents: getEventsMock,
  getAttendeeHistory: getHistoryMock,
}));

function createTestRouter(): Router {
  const Empty = { render: () => null };

  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/events', name: 'events', component: Empty },
      { path: '/events/:id', name: 'event-details', component: Empty },
    ],
  });
}

async function mountAt(path: string) {
  const router = createTestRouter();
  const pinia = createPinia();

  setActivePinia(pinia);

  await router.push(path);
  await router.isReady();

  const wrapper = mount(EventDetailsView, {
    global: {
      plugins: [router, pinia],
    },
  });

  await flushPromises();

  return { wrapper, router };
}

function findButton(
  wrapper: Awaited<ReturnType<typeof mountAt>>['wrapper'],
  text: string,
) {
  return wrapper.findAll('button').find((button) => button.text() === text);
}

describe('EventDetailsView', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getEventsMock.mockResolvedValue([]);
    getHistoryMock.mockResolvedValue({});
  });

  it('loads and renders the event', async () => {
    getEventByIdMock.mockResolvedValue(liveEvent);

    const { wrapper } = await mountAt('/events/evt-001');

    expect(getEventByIdMock).toHaveBeenCalledWith('evt-001');
    expect(wrapper.find('h1').text()).toBe('Frontend Architecture Meetup');
    expect(wrapper.find('[data-testid="event-status"]').text()).toBe('Live');
    expect(wrapper.find('[data-testid="event-location"]').text()).toBe(
      'Athens',
    );
    expect(wrapper.find('[data-testid="event-attendees"]').text()).toBe('184');
    expect(wrapper.text()).toContain('Thu, 27 Aug 2026 · 18:30 UTC');
  });

  it('marks the current status and disables its button', async () => {
    getEventByIdMock.mockResolvedValue(liveEvent);

    const { wrapper } = await mountAt('/events/evt-001');

    const liveButton = findButton(wrapper, 'Live')!;
    const finishedButton = findButton(wrapper, 'Finished')!;

    expect(liveButton.attributes('aria-pressed')).toBe('true');
    expect(liveButton.attributes('disabled')).toBeDefined();
    expect(finishedButton.attributes('aria-pressed')).toBe('false');
    expect(finishedButton.attributes('disabled')).toBeUndefined();
  });

  it('shows "Event not found" for a 404', async () => {
    getEventByIdMock.mockRejectedValue(
      new ApiError('Request failed with status 404', 404),
    );

    const { wrapper } = await mountAt('/events/missing');

    expect(wrapper.find('[role="alert"]').text()).toContain('Event not found');
  });

  it('changes the status and updates the events list', async () => {
    getEventsMock.mockResolvedValue([{ ...liveEvent }]);
    getEventByIdMock.mockResolvedValue(liveEvent);
    updateEventMock.mockResolvedValue({ ...liveEvent, status: 'finished' });

    const { wrapper } = await mountAt('/events/evt-001');
    const store = useEventsStore();

    await store.fetchEvents();

    await findButton(wrapper, 'Finished')!.trigger('click');
    await flushPromises();

    expect(updateEventMock).toHaveBeenCalledWith('evt-001', {
      status: 'finished',
    });
    expect(wrapper.find('[data-testid="event-status"]').text()).toBe(
      'Finished',
    );
    expect(store.events[0]?.status).toBe('finished');
  });

  it('keeps the event visible when a status update fails', async () => {
    getEventByIdMock.mockResolvedValue(liveEvent);
    updateEventMock.mockRejectedValue(new Error('Server unavailable'));

    const { wrapper } = await mountAt('/events/evt-001');

    await findButton(wrapper, 'Finished')!.trigger('click');
    await flushPromises();

    expect(wrapper.find('h1').text()).toBe('Frontend Architecture Meetup');
    expect(wrapper.find('[role="alert"]').text()).toBe('Server unavailable');
  });

  it('shows live attendee updates for events the store knows', async () => {
    getEventsMock.mockResolvedValue([{ ...liveEvent }]);
    getEventByIdMock.mockResolvedValue(liveEvent);

    const { wrapper } = await mountAt('/events/evt-001');
    const store = useEventsStore();

    await store.fetchEvents();

    store.handleSocketMessage({
      type: 'event.attendees.updated',
      data: { eventId: 'evt-001', attendees: 200 },
    });
    await flushPromises();

    expect(wrapper.find('[data-testid="event-attendees"]').text()).toBe('200');
  });

  it('loads the event list when opened directly', async () => {
    getEventsMock.mockResolvedValue([{ ...liveEvent }]);
    getEventByIdMock.mockResolvedValue(liveEvent);

    await mountAt('/events/evt-001');

    expect(getEventsMock).toHaveBeenCalledOnce();
    expect(useEventsStore().events).toHaveLength(1);
  });

  it("prefers the store's live attendee count", async () => {
    getEventsMock.mockResolvedValue([{ ...liveEvent, attendees: 444 }]);
    getEventByIdMock.mockResolvedValue({ ...liveEvent, attendees: 184 });

    const { wrapper } = await mountAt('/events/evt-001');

    expect(wrapper.find('[data-testid="event-attendees"]').text()).toBe('444');
  });

  it('shows the end time and an attendees chart', async () => {
    getEventByIdMock.mockResolvedValue(liveEvent);
    getEventsMock.mockResolvedValue([{ ...liveEvent }]);
    getHistoryMock.mockResolvedValue({
      'evt-001': [
        { at: '2026-08-27T18:30:00Z', attendees: 180 },
        { at: '2026-08-27T18:30:02Z', attendees: 184 },
      ],
    });

    const { wrapper } = await mountAt('/events/evt-001');

    expect(wrapper.text()).toContain('Thu, 27 Aug 2026 · 21:00 UTC');
    expect(wrapper.text()).toContain('Attendees over time');
    expect(wrapper.findAll('.chart__table tbody tr')).toHaveLength(2);
  });

  it('reloads when the route id changes', async () => {
    getEventByIdMock.mockImplementation(async (id: string) =>
      id === 'evt-001' ? liveEvent : upcomingEvent,
    );

    const { wrapper, router } = await mountAt('/events/evt-001');

    expect(wrapper.find('h1').text()).toBe('Frontend Architecture Meetup');

    await router.push('/events/evt-002');
    await flushPromises();

    expect(getEventByIdMock).toHaveBeenLastCalledWith('evt-002');
    expect(wrapper.find('h1').text()).toBe('Cloud Engineering Conference');
  });
});
