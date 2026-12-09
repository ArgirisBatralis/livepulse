import { expect, test, type WebSocketRoute } from '@playwright/test';

const API = 'http://localhost:3000';
const WS = 'ws://localhost:3001';

const events = [
  {
    id: 'evt-001',
    title: 'Frontend Architecture Meetup',
    category: 'Technology',
    status: 'live',
    startsAt: '2026-08-27T18:30:00Z',
    endsAt: '2026-08-27T21:00:00Z',
    location: 'Athens',
    attendees: 184,
  },
  {
    id: 'evt-002',
    title: 'Cloud Engineering Conference',
    category: 'Technology',
    status: 'upcoming',
    startsAt: '2026-08-28T09:00:00Z',
    endsAt: '2026-08-28T17:00:00Z',
    location: 'Thessaloniki',
    attendees: 320,
  },
  {
    id: 'evt-003',
    title: 'Product Design Workshop',
    category: 'Design',
    status: 'finished',
    startsAt: '2026-08-26T15:00:00Z',
    endsAt: '2026-08-26T18:00:00Z',
    location: 'Patras',
    attendees: 96,
  },
];

test.describe('Events', () => {
  let socket: WebSocketRoute | undefined;

  test.beforeEach(async ({ page }) => {
    socket = undefined;

    await page.routeWebSocket(WS, (ws) => {
      socket = ws;
    });

    await page.route(`${API}/history`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: '{}',
      });
    });

    await page.route(`${API}/events`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(events),
      });
    });
  });

  test('displays the events page', async ({ page }) => {
    await page.goto('/events');

    await expect(
      page.getByRole('heading', { name: 'Live Events' }),
    ).toBeVisible();

    await expect(
      page.getByText('Monitor events and updates in real time.'),
    ).toBeVisible();

    const table = page.getByRole('table');

    await expect(table.getByText('Frontend Architecture Meetup')).toBeVisible();
    await expect(table.getByText('Cloud Engineering Conference')).toBeVisible();
    await expect(table.getByText('Product Design Workshop')).toBeVisible();

    await expect(page.locator('.stat', { hasText: 'Live now' })).toContainText(
      '1',
    );
    await expect(
      page.locator('.stat', { hasText: 'Total attendees' }),
    ).toContainText('600');

    await expect(page.getByRole('status').first()).toContainText('Connected');
  });

  test('filters events by status', async ({ page }) => {
    await page.goto('/events');

    const table = page.getByRole('table');

    await expect(table.getByText('Frontend Architecture Meetup')).toBeVisible();

    const liveFilter = page.getByRole('button', { name: 'Live', exact: true });

    await liveFilter.click();

    await expect(liveFilter).toHaveAttribute('aria-pressed', 'true');
    await expect(table.getByText('Frontend Architecture Meetup')).toBeVisible();
    await expect(table.getByText('Cloud Engineering Conference')).toHaveCount(
      0,
    );
    await expect(table.getByText('Product Design Workshop')).toHaveCount(0);
  });

  test('shows live attendee updates from the WebSocket', async ({ page }) => {
    await page.goto('/events');

    const liveRow = page
      .getByTestId('event-row')
      .filter({ hasText: 'Frontend Architecture Meetup' });

    await expect(liveRow).toContainText('184');
    await expect.poll(() => socket).toBeDefined();

    socket!.send(
      JSON.stringify({
        type: 'event.attendees.updated',
        data: { eventId: 'evt-001', attendees: 185 },
      }),
    );

    await expect(liveRow).toContainText('185');
    await expect(page.getByTestId('activity-item').first()).toContainText(
      '184 → 185',
    );
  });

  test('opens an event details page', async ({ page }) => {
    await page.route(`${API}/events/evt-001`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(events[0]),
      });
    });

    await page.goto('/events');

    await page
      .getByRole('link', { name: 'Frontend Architecture Meetup' })
      .click();

    await expect(page).toHaveURL('/events/evt-001');

    await expect(
      page.getByRole('heading', { name: 'Frontend Architecture Meetup' }),
    ).toBeVisible();

    await expect(page.getByTestId('event-location')).toHaveText('Athens');
    await expect(page.getByTestId('event-status')).toHaveText('Live');
    await expect(page.getByTestId('event-attendees')).toHaveText('184');
  });

  test('updates an event status', async ({ page }) => {
    await page.route(`${API}/events/evt-001`, async (route) => {
      const request = route.request();

      if (request.method() === 'PATCH') {
        expect(request.postDataJSON()).toEqual({ status: 'finished' });

        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ...events[0], status: 'finished' }),
        });

        return;
      }

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(events[0]),
      });
    });

    await page.goto('/events/evt-001');

    await expect(page.getByTestId('event-status')).toHaveText('Live');

    await page.getByRole('button', { name: 'Finished' }).click();

    await expect(page.getByTestId('event-status')).toHaveText('Finished');
  });

  test('shows a not-found page for an unknown route', async ({ page }) => {
    await page.goto('/this-page-does-not-exist');

    await expect(page.getByRole('heading', { name: '404' })).toBeVisible();

    await expect(
      page.getByText('The page you are looking for does not exist.'),
    ).toBeVisible();
  });
});
