// lightweight mock traffic incidents
const incidents = [
  { id: 'inc_1', loc: [ -73.935242, 40.73061 ], desc: 'Slow traffic' },
  { id: 'inc_2', loc: [ -0.1278, 51.5074 ], desc: 'Roadworks' },
  { id: 'inc_3', loc: [ 72.8777, 19.0760 ], desc: 'Accident' }
];

function getTraffic() {
  const now = Date.now();
  return incidents.map((it, idx) => ({
    id: `traffic_${it.id}`,
    type: 'traffic',
    latitude: Number(it.loc[1]),
    longitude: Number(it.loc[0]),
    altitude: 0,
    timestamp: now - idx * 1000,
    metadata: { description: it.desc }
  }));
}

module.exports = { getTraffic };
