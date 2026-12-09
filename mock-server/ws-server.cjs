const { WebSocketServer } = require('ws');

const wss = new WebSocketServer({
  port: 3001,
});

let attendees = 184;

wss.on('connection', (socket) => {
  console.log('WebSocket client connected');

  const interval = setInterval(() => {
    attendees += 1;

    socket.send(
      JSON.stringify({
        type: 'event.attendees.updated',
        data: {
          eventId: 'evt-001',
          attendees,
        },
      }),
    );
  }, 3000);

  socket.on('close', () => {
    clearInterval(interval);
    console.log('WebSocket client disconnected');
  });
});

console.log('Mock WebSocket server running on ws://localhost:3001');
