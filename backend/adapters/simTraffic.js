// Simulated traffic / moving cars for demo
async function getSimulatedCars() {
  const base = [
    { lat: 19.0760, lon: 72.8777 }, // Mumbai
    { lat: 18.5204, lon: 73.8567 }  // Pune
  ];

  return base.flatMap((b, i) => {
    return Array.from({ length: 20 }).map((_, j) => {
      const offset = Math.sin(Date.now() / 1000 + j) * 0.01;

      return {
        id: `car_${i}_${j}`,
        type: 'vehicle',
        latitude: Number((b.lat + offset).toFixed(6)),
        longitude: Number((b.lon + offset).toFixed(6)),
        altitude: 0,
        timestamp: Date.now(),
        metadata: {
          speed: 40 + Math.random() * 20,
          heading: Math.floor(Math.random() * 360)
        }
      };
    });
  });
}

module.exports = { getSimulatedCars };
