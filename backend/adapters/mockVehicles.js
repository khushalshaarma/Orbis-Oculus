// Moving mock vehicles along predefined routes. Keeps state between polls.
const routes = [
  // simple circular route near San Francisco
  [ [ -122.42, 37.77 ], [ -122.41, 37.78 ], [ -122.40, 37.77 ], [ -122.41, 37.76 ] ],
  // route near New York
  [ [ -74.01, 40.70 ], [ -73.99, 40.72 ], [ -73.98, 40.71 ], [ -73.99, 40.69 ] ],
  // route near London
  [ [ -0.13, 51.50 ], [ -0.12, 51.51 ], [ -0.11, 51.50 ], [ -0.12, 51.49 ] ]
];

const vehicles = [];
for (let i = 0; i < 30; i++) {
  const route = routes[i % routes.length];
  vehicles.push({
    id: `veh_${i}`,
    type: 'vehicle',
    routeIndex: 0,
    route,
    progress: Math.random(),
    speed: 0.01 + Math.random() * 0.02,
    metadata: { plate: `WV${1000 + i}` }
  });
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function interpRoute(route, progress) {
  const seg = Math.floor(progress * route.length) % route.length;
  const next = (seg + 1) % route.length;
  const localT = (progress * route.length) % 1;
  const lon = lerp(route[seg][0], route[next][0], localT);
  const lat = lerp(route[seg][1], route[next][1], localT);
  return [lon, lat];
}

function getVehicles() {
  const now = Date.now();
  const out = vehicles.map((v) => {
    v.progress = (v.progress + v.speed * 0.05) % 1.0;
    const [lon, lat] = interpRoute(v.route, v.progress);
    return {
      id: v.id,
      type: 'vehicle',
      latitude: Number(lat.toFixed(6)),
      longitude: Number(lon.toFixed(6)),
      altitude: 0,
      timestamp: now,
      metadata: v.metadata
    };
  });
  return out;
}

module.exports = { getVehicles };
