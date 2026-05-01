// Load environment early
require('dotenv').config();
const path = require('path');
const express = require('express');
const http = require('http');
const sockets = require('./sockets');
const aggregator = require('./services/aggregator');

const app = express();
const server = http.createServer(app);

// Log presence of important keys (masked length only)
const _has = (k) => !!(process.env[k]);
try {
  console.log('Env: WINDY_API_KEY set?', _has('WINDY_API_KEY') ? `yes (len=${String(process.env.WINDY_API_KEY).length})` : 'no');
  console.log('Env: OPENWEATHER_KEY set?', _has('OPENWEATHER_KEY') ? `yes (len=${String(process.env.OPENWEATHER_KEY).length})` : 'no');
  console.log('Env: MAX_ENTITIES', process.env.MAX_ENTITIES || '500');
  console.log('Env: POLL_INTERVAL', process.env.POLL_INTERVAL || '15000');
} catch (e) {}

// Basic routes
app.use(express.json());
app.use('/api', require('./routes'));

// Serve frontend if built (optional)
const frontendDist = path.join(__dirname, '..', 'frontend', 'dist');
try {
  app.use(express.static(frontendDist));
} catch (e) {
  // ignore if dist doesn't exist
}

// Start aggregator polling (config from .env)
aggregator.start();

// Attach socket.io (sockets will read CORS origin from env)
sockets(server, aggregator);

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`WorldView backend running on http://localhost:${PORT}`);
});
