const axios = require('axios');

async function getWeather() {
  try {
    const key = process.env.OPENWEATHER_KEY;
    if (!key) return [];
    // For demonstration we'll fetch weather for a small list of cities
    const cities = [
      { name: 'Mumbai', lat: 19.0760, lon: 72.8777 },
      { name: 'New York', lat: 40.7128, lon: -74.0060 },
      { name: 'London', lat: 51.5074, lon: -0.1278 },
      { name: 'Tokyo', lat: 35.6762, lon: 139.6503 }
    ];

    const calls = cities.map((c) => {
      const url = `https://api.openweathermap.org/data/2.5/weather?lat=${c.lat}&lon=${c.lon}&units=metric&appid=${key}`;
      return axios.get(url, { timeout: 5000 }).then((r) => ({ city: c.name, data: r.data })).catch(() => null);
    });

    const results = await Promise.all(calls);
    const out = [];
    for (const r of results) {
      if (!r || !r.data) continue;
      const d = r.data;
      const id = `weather_${d.name || r.city}`;
      out.push({
        id,
        type: 'weather',
        latitude: Number(d.coord.lat || 0),
        longitude: Number(d.coord.lon || 0),
        altitude: 0,
        timestamp: Date.now(),
        metadata: {
          temp: d.main && d.main.temp,
          wind: d.wind && d.wind.speed,
          clouds: d.clouds && d.clouds.all,
          description: d.weather && d.weather[0] && d.weather[0].description
        }
      });
    }

    return out;
  } catch (err) {
    console.error('weather adapter error', err && err.message ? err.message : err);
    return [];
  }
}

module.exports = { getWeather };
