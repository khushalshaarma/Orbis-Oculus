// static cameras (non-live)
function getCameras() {
  const now = Date.now();
  const cams = [
    { id: 'cam_paris', lat: 48.8566, lon: 2.3522, name: 'Paris Camera' },
    { id: 'cam_nyc', lat: 40.7128, lon: -74.0060, name: 'NYC Camera' },
    { id: 'cam_tokyo', lat: 35.6762, lon: 139.6503, name: 'Tokyo Camera' }
  ];
  return cams.map((c) => ({
    id: c.id,
    type: 'camera',
    latitude: c.lat,
    longitude: c.lon,
    altitude: 20,
    timestamp: now,
    metadata: { name: c.name }
  }));
}

module.exports = { getCameras };
