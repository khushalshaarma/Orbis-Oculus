// USGS adapter - fetch recent earthquakes and normalize to strict schema
const axios = require('axios');
const USGS_URL = process.env.USGS_URL || 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_hour.geojson';

async function getEarthquakes() {
  try {
    const res = await axios.get(USGS_URL, { timeout: 5000 });
    const geo = res && res.data;
    if (!geo || !geo.features) return [];

    return geo.features.map((f) => {
      const coords = (f.geometry && f.geometry.coordinates) || [0, 0, 0];
      return {
        id: `usgs_${f.id}`,
        type: 'earthquake',
        latitude: Number(coords[1] || 0),
        longitude: Number(coords[0] || 0),
        altitude: Number(coords[2] || 0) * -1 || 0,
        timestamp: Number((f.properties && f.properties.time) || Date.now()),
        metadata: {
          mag: (f.properties && f.properties.mag) || 0,
          place: (f.properties && f.properties.place) || '',
          url: (f.properties && f.properties.url) || ''
        }
      };
    });
  } catch (err) {
    console.error('USGS adapter error', err && err.message ? err.message : err);
    return [];
  }
}

module.exports = { getEarthquakes };
