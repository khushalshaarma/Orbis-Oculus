// Simple mock satellite generator - keeps internal state so satellites move
const SAT_COUNT = 40;
const sats = [];

for (let i = 0; i < SAT_COUNT; i++) {
  sats.push({
    id: `sat_${i}`,
    type: 'satellite',
    phase: Math.random() * Math.PI * 2,
    incl: 20 + Math.random() * 70,
    r: 400000 + Math.random() * 200000,
    metadata: { name: `MockSat ${i}`, index: i }
  });
}

function getSatellites() {
  const t = Date.now() / 1000;
  return sats.map((s, idx) => {
    const speed = 0.0005 + ((idx % 10) * 0.00002);
    const angle = t * speed + s.phase;
    const lat = Math.sin(angle) * s.incl;
    const lon = ((angle * 180 / Math.PI) % 360) - 180;
    return {
      id: s.id,
      type: 'satellite',
      latitude: Number(lat.toFixed(6)),
      longitude: Number(lon.toFixed(6)),
      altitude: Math.round(s.r),
      timestamp: Date.now(),
      metadata: s.metadata
    };
  });
}

module.exports = { getSatellites };
