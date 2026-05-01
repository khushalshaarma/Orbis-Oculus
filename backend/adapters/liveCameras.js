const axios = require('axios');

const FALLBACK_CAMERAS = () => {
  const now = Date.now();
  return [
    {
      id: 'cam_mumbai',
      type: 'camera_live',
      latitude: 19.0760,
      longitude: 72.8777,
      altitude: 50,
      timestamp: now,
      metadata: {
        name: 'Mumbai Live Cam',
        streamUrl: 'https://www.youtube.com/embed/5qap5aO4i9A'
      }
    },
    {
      id: 'cam_liv_stream_1',
      type: 'camera_live',
      latitude: 40.7128,
      longitude: -74.0060,
      altitude: 60,
      timestamp: now,
      metadata: {
        name: 'NYC Street Cam',
        streamUrl: 'https://www.youtube.com/embed/aqz-KE-bpKQ'
      }
    }
  ];
};

function extractStream(player) {
  if (!player) return null;
  if (typeof player === 'string') {
    // if it's raw iframe HTML, extract src
    const m = player.match(/src=["']([^"']+)["']/);
    if (m && m[1]) return m[1];
    return player;
  }
  // sometimes player may be an object
  if (player && player.embed) return extractStream(player.embed);
  return null;
}

async function fetchFromWindy(url, options) {
  const res = await axios.get(url, options);
  if (!res || !res.data || !res.data.result || !res.data.result.webcams) return [];
  const cams = res.data.result.webcams;
  const out = cams.map((cam) => {
    const player = cam.player && cam.player.live ? cam.player.live : cam.player;
    const stream = extractStream(player && player.embed ? player.embed : player);
    const title = cam.title || (cam.location && cam.location.city) || 'Webcam';
    return {
      id: `cam_${cam.id}`,
      type: 'camera_live',
      latitude: Number((cam.location && cam.location.latitude) || 0),
      longitude: Number((cam.location && cam.location.longitude) || 0),
      altitude: 0,
      timestamp: Date.now(),
      metadata: {
        name: title,
        streamUrl: stream
      }
    };
  }).filter((c) => c.metadata && c.metadata.streamUrl && typeof c.metadata.streamUrl === 'string');

  return out.slice(0, 100);
}

async function getLiveCameras() {
  const key = process.env.WINDY_API_KEY;
  if (!key) {
    console.warn('WINDY_API_KEY not configured — returning fallback live cameras');
    return FALLBACK_CAMERAS();
  }

  // Mumbai example: nearby within 50km
  const lat = 19.0760, lon = 72.8777, radius = 50;

  // Windy moved to API v3; v2 endpoints often return 404. Prefer v3 endpoints and header name.
  const tryUrls = [
    // v3 webcams list with nearby param
    `https://api.windy.com/webcams/api/v3/webcams?nearby=${lat},${lon},${radius}&show=player,location`,
    // alternate encoding
    `https://api.windy.com/webcams/api/v3/webcams?nearby=${lat},${lon},${radius}&show=player`,
    // fallback to v2 patterns in case older key/plan requires it (we try both header and query key)
    `https://api.windy.com/api/webcams/v2/list/nearby=${lat},${lon},${radius}?show=webcams:player`,
    `https://api.windy.com/api/webcams/v2/list/nearby?lat=${lat}&lon=${lon}&radius=${radius}&show=webcams:player`
  ];

  for (const u of tryUrls) {
    try {
      console.log('liveCameras adapter: attempting Windy URL (header):', u);
      // v3 expects header `x-windy-api-key`
      const headerName = u.includes('/webcams/api/v3') ? 'x-windy-api-key' : 'x-windy-key';
      const res = await fetchFromWindy(u, { headers: { [headerName]: key }, timeout: 8000 });
      if (res && res.length) return res;
    } catch (err) {
      if (err && err.response) {
        console.warn('Windy header request failed:', err.response.status, err.response.data || err.response.statusText);
      } else {
        console.warn('Windy header request failed:', err && err.message ? err.message : err);
      }
    }

    try {
      const u2 = u + `&key=${encodeURIComponent(key)}`;
      console.log('liveCameras adapter: attempting Windy URL (param):', u2);
      const res2 = await fetchFromWindy(u2, { timeout: 8000 });
      if (res2 && res2.length) return res2;
    } catch (err2) {
      if (err2 && err2.response) {
        console.warn('Windy query param request failed:', err2.response.status, err2.response.data || err2.response.statusText);
      } else {
        console.warn('Windy query param request failed:', err2 && err2.message ? err2.message : err2);
      }
    }
  }

  console.error('liveCameras adapter: Windy API unavailable or returned no streams — using fallback cameras');
  return FALLBACK_CAMERAS();
}

module.exports = { getLiveCameras };
