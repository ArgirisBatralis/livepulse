import { createServer } from 'node:http';
import { WebSocket, WebSocketServer } from 'ws';

import { createSeedEvents } from './seed.js';
import { STATUSES, createSimulation } from './simulation.js';

const API_PORT = Number(process.env.API_PORT ?? 3000);
const WS_PORT = Number(process.env.WS_PORT ?? 3001);
const TICK_MS = Number(process.env.TICK_MS ?? 2000);
const MAX_BODY_BYTES = 10_000;

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, PATCH, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

const simulation = createSimulation(createSeedEvents());

const wss = new WebSocketServer({ port: WS_PORT });

function broadcast(message) {
  const payload = JSON.stringify(message);

  for (const client of wss.clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  }
}

function sendJson(res, status, body) {
  res.writeHead(status, {
    ...CORS_HEADERS,
    'Content-Type': 'application/json',
  });
  res.end(JSON.stringify(body));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';

    req.on('data', (chunk) => {
      raw += chunk;

      if (raw.length > MAX_BODY_BYTES) {
        reject(new Error('Request body too large'));
        req.destroy();
      }
    });

    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Request body must be valid JSON'));
      }
    });

    req.on('error', reject);
  });
}

async function handleRequest(req, res) {
  const { pathname } = new URL(req.url ?? '/', `http://${req.headers.host}`);
  const eventMatch = pathname.match(/^\/events\/([^/]+)$/);

  if (req.method === 'OPTIONS') {
    res.writeHead(204, CORS_HEADERS);
    res.end();
    return;
  }

  if (req.method === 'GET' && pathname === '/events') {
    sendJson(res, 200, simulation.list());
    return;
  }

  if (req.method === 'GET' && pathname === '/history') {
    sendJson(res, 200, simulation.history());
    return;
  }

  if (eventMatch && req.method === 'GET') {
    const event = simulation.get(decodeURIComponent(eventMatch[1]));

    if (!event) {
      sendJson(res, 404, { error: 'Event not found' });
      return;
    }

    sendJson(res, 200, event);
    return;
  }

  if (eventMatch && req.method === 'PATCH') {
    let body;

    try {
      body = await readJsonBody(req);
    } catch (error) {
      sendJson(res, 400, { error: error.message });
      return;
    }

    if (!STATUSES.includes(body?.status)) {
      sendJson(res, 400, {
        error: `status must be one of: ${STATUSES.join(', ')}`,
      });
      return;
    }

    const updated = simulation.setStatus(
      decodeURIComponent(eventMatch[1]),
      body.status,
    );

    if (!updated) {
      sendJson(res, 404, { error: 'Event not found' });
      return;
    }

    broadcast({ type: 'event.updated', data: updated });
    sendJson(res, 200, updated);
    return;
  }

  sendJson(res, 404, { error: 'Not found' });
}

const api = createServer((req, res) => {
  handleRequest(req, res).catch((error) => {
    console.error(error);
    sendJson(res, 500, { error: 'Internal server error' });
  });
});

api.listen(API_PORT, () => {
  console.log(`REST API      http://localhost:${API_PORT}/events`);
  console.log(`WebSocket     ws://localhost:${WS_PORT}`);
  console.log(`Simulation    one tick every ${TICK_MS}ms`);
});

setInterval(() => {
  for (const message of simulation.tick()) {
    broadcast(message);
  }
}, TICK_MS);
