const express = require('express');
const router = express.Router();
const axios = require('axios');

router.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: Date.now() });
});

router.get('/entities', (req, res) => {
  // lightweight endpoint to return latest entities (no filtering)
  try {
    const aggregator = require('../services/aggregator');
    const data = aggregator.getLatest();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'failed to load entities' });
  }
});

// Proxy OpenWeather map tiles so frontend doesn't call external API directly
router.get('/tiles/openweather/:z/:x/:y.png', async (req, res) => {
  try {
    const { z, x, y } = req.params;
    const key = process.env.OPENWEATHER_KEY;
    if (!key) return res.status(500).send('OpenWeather key not configured');
    const url = `https://tile.openweathermap.org/map/clouds_new/${z}/${x}/${y}.png?appid=${key}`;
    const r = await axios.get(url, { responseType: 'arraybuffer', timeout: 8000 });
    const ct = r.headers['content-type'] || 'image/png';
    res.setHeader('Content-Type', ct);
    // allow caching of tiles for short period
    res.setHeader('Cache-Control', 'public, max-age=60');
    res.send(r.data);
  } catch (err) {
    console.error('Tile proxy error', err && err.message ? err.message : err);
    res.status(502).send('Tile proxy error');
  }
});

// Debug endpoint for Windy webcams (returns raw response or error) - local use only
router.get('/debug/windy', async (req, res) => {
  try {
    const key = process.env.WINDY_API_KEY;
    if (!key) return res.status(400).json({ error: 'WINDY_API_KEY not configured' });
    // Use Windy Webcams API v3 (newer endpoint and header name). Older v2 paths return 404.
    const url = 'https://api.windy.com/webcams/api/v3/webcams?nearby=19.0760,72.8777,50&show=player';
    // Windy docs specify header name `x-windy-api-key` for API v3
    const r = await axios.get(url, { headers: { 'x-windy-api-key': key }, timeout: 10000 });
    return res.json({ status: r.status, data: r.data });
  } catch (err) {
    if (err && err.response) return res.status(err.response.status).json({ status: err.response.status, data: err.response.data });
    return res.status(500).json({ error: err && err.message ? err.message : 'unknown error' });
  }
});

// Simple geocoding proxy using Nominatim (OpenStreetMap)
// GET /api/geocode?q=address&limit=5
router.get('/geocode', async (req, res) => {
  try {
    const q = String(req.query.q || '');
    const limit = Number(req.query.limit) || 5;
    if (!q) return res.status(400).json({ error: 'missing query parameter q' });
    const url = 'https://nominatim.openstreetmap.org/search';
    const r = await axios.get(url, {
      params: { q, format: 'json', addressdetails: 1, limit },
      headers: { 'User-Agent': 'WorldView/1.0 (+https://example.com)' },
      timeout: 8000
    });
    return res.json(r.data);
  } catch (err) {
    if (err && err.response) return res.status(err.response.status).json({ status: err.response.status, data: err.response.data });
    return res.status(500).json({ error: err && err.message ? err.message : 'unknown error' });
  }
});

module.exports = router;
