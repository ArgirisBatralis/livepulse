# LivePulse

[![CI](https://github.com/ArgirisBatralis/livepulse/actions/workflows/ci.yml/badge.svg)](https://github.com/ArgirisBatralis/livepulse/actions/workflows/ci.yml)

**Live demo: [livepulse-argibat.vercel.app](https://livepulse-argibat.vercel.app)**
(runs in [demo mode](#demo-mode), with the simulation in your browser)

A real-time events dashboard built with Vue 3 and TypeScript. It lists events
from a REST API, keeps them up to date over a WebSocket connection (with
automatic reconnection), and lets you filter events and change their status.
A small Node mock server simulates a live schedule, so there is always
something happening.

![LivePulse dashboard showing live events, attendee trends and the activity feed](docs/screenshot.png)

## Features

- Dark "control room" dashboard: summary tiles, events table, live activity feed
- Live updates over WebSocket, with the connection state in the header
- Status changes reach every open tab instantly
- Events move from upcoming to live to finished on their own, as their
  scheduled times pass
- Attendee trend sparklines per event, and an interactive attendees-over-time
  chart (crosshair tooltip, keyboard support, data table) on the details page
- Attendee changes flash next to the count and are logged in the activity feed
- Automatic reconnection with exponential backoff (1s, 2s, 4s … up to 30s)
- Status filters (All / Live / Upcoming / Finished)
- Responsive: on phones, table rows become stacked cards

## Tech stack

| Area               | Technology                                                                |
| ------------------ | ------------------------------------------------------------------------- |
| Framework          | Vue 3 (`<script setup>` SFCs)                                             |
| Language           | TypeScript (strict, checked with `vue-tsc`)                               |
| Build / dev server | Vite                                                                      |
| State              | Pinia                                                                     |
| Routing            | Vue Router                                                                |
| Real-time          | Native WebSocket, wrapped in a typed reconnecting client                  |
| Charts             | Hand-built SVG components (no chart library)                              |
| Mock backend       | Node `http` + `ws`, with a simulated event schedule                       |
| Unit tests         | Vitest, Vue Test Utils, jsdom                                             |
| E2E tests          | Playwright                                                                |
| Styling            | Plain CSS with design tokens (custom properties), scoped component styles |
| Fonts              | Inter and JetBrains Mono, self-hosted via Fontsource                      |
| Code quality       | ESLint, Prettier                                                          |

## Getting started

Requirements: Node.js 22 or newer, and npm.

```bash
npm install
```

Run the mock server and the app, each in its own terminal:

```bash
npm run mock   # REST API on :3000 and WebSocket on :3001
npm run dev    # App on http://localhost:5173
```

The app uses these URLs by default. To point it at other servers, copy
`.env.example` to `.env` and edit it:

```env
VITE_API_BASE_URL=http://localhost:3000
VITE_WS_URL=ws://localhost:3001
```

## The mock server

`mock-server/` holds all state in memory and serves both the REST API and the
WebSocket, so the two always agree. Event times are set relative to when the
server starts: some events are live, one goes live two minutes in, another ends
four minutes in. Restart the server to reset the schedule.

| Endpoint            | Description                                            |
| ------------------- | ------------------------------------------------------ |
| `GET /events`       | All events                                             |
| `GET /events/:id`   | One event (404 if unknown)                             |
| `PATCH /events/:id` | Change `status` (`upcoming`, `live`, `finished`)       |
| `GET /history`      | Recent attendee counts per event, for the trend charts |

Every two seconds the server moves attendee counts for live events and
registrations for upcoming ones, and switches events to live or finished when
their start or end time passes. A manual status change holds until the next
scheduled boundary. Ports and the tick interval can be set with `API_PORT`,
`WS_PORT` and `TICK_MS`.

WebSocket messages:

```ts
{ type: 'event.updated', data: Event }
{ type: 'event.attendees.updated', data: { eventId: string; attendees: number } }
```

## Demo mode

The hosted demo has no server. It is built with `npm run build:demo`, which
loads `.env.demo` (`VITE_DEMO_MODE=true`). In this mode the app runs the same
simulation as `mock-server/` inside the browser, and the services read from it
instead of calling the REST API and WebSocket. Everything else (store,
components, charts) is unchanged. Each visitor gets their own simulation, so
status changes are not shared between tabs. To try it locally:

```bash
npm run preview:demo   # Demo build on http://localhost:4173
```

`vercel.json` holds the deploy settings: the demo build command and a rewrite
so that deep links such as `/events/evt-001` load the app.

## Scripts

| Command                | What it does                                   |
| ---------------------- | ---------------------------------------------- |
| `npm run dev`          | Start the Vite dev server                      |
| `npm run mock`         | Start the mock REST + WebSocket server         |
| `npm run build`        | Type-check and build for production (`dist/`)  |
| `npm run preview`      | Serve the production build locally             |
| `npm run build:demo`   | Build the serverless demo (see Demo mode)      |
| `npm run preview:demo` | Build and serve the demo locally               |
| `npm run typecheck`    | Type-check only                                |
| `npm run lint`         | Lint with ESLint (`lint:fix` to auto-fix)      |
| `npm run format`       | Format with Prettier (`format:check` to check) |
| `npm test`             | Unit tests in watch mode                       |
| `npm run test:run`     | Unit tests, single run                         |
| `npm run test:e2e`     | Playwright end-to-end tests                    |
| `npm run test:e2e:ui`  | Playwright in interactive UI mode              |

E2E tests mock both the REST API and the WebSocket in the browser, so only the
dev server needs to be running (Playwright starts it if it isn't). The first
time, install the browser with `npx playwright install chromium`.

## Continuous integration

GitHub Actions (`.github/workflows/ci.yml`) runs on every push to `main` and
every pull request: format check, lint, type check, unit tests, production
build and the Playwright end-to-end tests.

## Project structure

```
src/
├── api/                    # Generic HTTP and WebSocket clients
├── app/
│   ├── config.ts           # API/WebSocket URLs and demo flag (env, with defaults)
│   ├── layout/             # AppHeader
│   └── router/             # Route definitions
├── features/
│   └── events/
│       ├── components/     # EventsTable, ActivityFeed, AttendeesChart,
│       │                   # AttendeeSparkline, StatCard, StatusBadge,
│       │                   # ConnectionStatus
│       ├── composables/    # useEventsLiveConnection (one app-wide socket)
│       ├── models/         # Types: Event, activity, history, socket messages
│       ├── services/       # REST calls and the live WebSocket client
│       ├── stores/         # Pinia store: events, filters, connection state,
│       │                   # activity feed, attendee history
│       ├── testing/        # Shared test fixtures
│       ├── utils/          # Status labels, date formatting, chart math
│       └── views/          # EventsView, EventDetailsView
├── demo/                   # In-browser backend for the hosted demo
├── shared/components/      # NotFoundView
├── style.css               # Design tokens and shared styles
└── main.ts
mock-server/
├── server.js               # HTTP + WebSocket server
├── simulation.js           # Schedule, attendee changes, history
├── seed.js                 # Demo events, timed relative to startup
└── *.d.ts                  # Types, so the demo can reuse the simulation
.github/workflows/ci.yml    # CI pipeline
e2e/                        # Playwright tests
```

## License

[MIT](LICENSE) © Argiris Batralis
