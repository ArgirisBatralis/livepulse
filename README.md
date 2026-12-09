# LivePulse

A real-time events dashboard built with Vue 3 and TypeScript. It lists events
from a REST API, keeps them up to date over a WebSocket connection (with
automatic reconnection), and lets you filter events and change their status.

## Features

- Dark "control room" dashboard: summary tiles, events table, live activity feed
- Events list with status filters (All / Live / Upcoming / Finished)
- Live updates over WebSocket, with the connection state in the header
- Attendee changes flash next to the count and are logged in the activity feed
- Automatic reconnection with exponential backoff (1s, 2s, 4s … up to 30s)
- Event details page with status changes (`PATCH /events/:id`)
- 404 page for unknown routes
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
| Mock backend       | `json-server` (REST) and `ws` (WebSocket)                                 |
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

The app needs the two mock servers. Run each command in its own terminal:

```bash
npm run api   # REST API on http://localhost:3000 (data in db.json)
npm run ws    # WebSocket server on ws://localhost:3001
npm run dev   # App on http://localhost:5173
```

The app uses these URLs by default. To point it at other servers, copy
`.env.example` to `.env` and edit it:

```env
VITE_API_BASE_URL=http://localhost:3000
VITE_WS_URL=ws://localhost:3001
```

> Status changes made in the app are saved to `db.json` by json-server.

## Scripts

| Command               | What it does                                   |
| --------------------- | ---------------------------------------------- |
| `npm run dev`         | Start the Vite dev server                      |
| `npm run build`       | Type-check and build for production (`dist/`)  |
| `npm run preview`     | Serve the production build locally             |
| `npm run typecheck`   | Type-check only                                |
| `npm run lint`        | Lint with ESLint (`lint:fix` to auto-fix)      |
| `npm run format`      | Format with Prettier (`format:check` to check) |
| `npm test`            | Unit tests in watch mode                       |
| `npm run test:run`    | Unit tests, single run                         |
| `npm run test:e2e`    | Playwright end-to-end tests                    |
| `npm run test:e2e:ui` | Playwright in interactive UI mode              |

E2E tests mock both the REST API and the WebSocket in the browser, so only the
dev server needs to be running (Playwright starts it if it isn't). The first time, install the browser
with `npx playwright install chromium`.

## Continuous integration

GitHub Actions (`.github/workflows/ci.yml`) runs on every push to `main` and
every pull request: format check, lint, type check, unit tests, production
build and the Playwright end-to-end tests.

## Project structure

```
src/
├── api/                    # Generic HTTP and WebSocket clients
├── app/
│   ├── config.ts           # API and WebSocket URLs (env, with defaults)
│   ├── layout/             # AppHeader
│   └── router/             # Route definitions
├── features/
│   └── events/
│       ├── components/     # EventsTable, ActivityFeed, StatCard, StatusBadge,
│       │                   # ConnectionStatus
│       ├── composables/    # useEventsLiveConnection (one app-wide socket)
│       ├── models/         # Types: Event, EventStatus, socket messages
│       ├── services/       # REST calls and the live WebSocket client
│       ├── stores/         # Pinia store: events, filters, connection state,
│       │                   # activity feed
│       ├── testing/        # Shared test fixtures
│       ├── utils/          # Status labels, date formatting
│       └── views/          # EventsView, EventDetailsView
├── shared/components/      # NotFoundView
├── style.css               # Design tokens and shared styles
└── main.ts
mock-server/ws-server.cjs   # Mock WebSocket server
.github/workflows/ci.yml    # CI pipeline
e2e/                        # Playwright tests
db.json                     # Mock REST data
```

## WebSocket messages

The server sends JSON messages of these shapes:

```ts
{ type: 'event.updated', data: Event }
{ type: 'event.attendees.updated', data: { eventId: string; attendees: number } }
```
