const EventEmitter = require('events');
const usgs = require('../adapters/usgs');
const mockSatellites = require('../adapters/mockSatellites');
const mockVehicles = require('../adapters/mockVehicles');
const mockTraffic = require('../adapters/mockTraffic');
const mockCameras = require('../adapters/mockCameras');
const liveCameras = require('../adapters/liveCameras');
const weatherAdapter = require('../adapters/weather');
const simTraffic = require('../adapters/simTraffic');

// strict schema for reference
// { id, type, latitude, longitude, altitude, timestamp, metadata }

class Aggregator extends EventEmitter {
  constructor() {
    super();
    this.entities = new Map();
    // read from env with fallback
    this.pollInterval = Number(process.env.POLL_INTERVAL || 15000);
    this.timer = null;
    this.maxEntities = Number(process.env.MAX_ENTITIES || 500);
  }

  async pollAll() {
    try {
      const [earthquakes, satellites, vehicles, traffic, cameras, liveCams, weather] = await Promise.all([
        usgs.getEarthquakes(),
        mockSatellites.getSatellites(),
        mockVehicles.getVehicles(),
        mockTraffic.getTraffic(),
        mockCameras.getCameras(),
        liveCameras.getLiveCameras(),
        weatherAdapter.getWeather()
      ]);

      // generate simulated cars separately (not via Promise.all to keep logic clear)
      const cars = await simTraffic.getSimulatedCars();

      const all = [
        ...earthquakes,
        ...satellites,
        ...vehicles,
        ...traffic,
        ...cameras,
        ...liveCams,
        ...weather,
        ...cars
      ];

      // merge into the Map store by id
      for (const e of all) {
        if (!e || !e.id) continue;
        this.entities.set(e.id, e);
      }

      // evict oldest if too many entities
      if (this.entities.size > this.maxEntities) {
        // convert to array and sort by timestamp ascending
        const arr = Array.from(this.entities.values());
        arr.sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
        const keep = arr.slice(-this.maxEntities);
        this.entities.clear();
        for (const e of keep) this.entities.set(e.id, e);
      }

      this.emit('updated');
    } catch (err) {
      console.error('Aggregator poll error', err);
    }
  }

  start() {
    if (this.timer) return;
    // initial poll immediately
    this.pollAll();
    this.timer = setInterval(() => this.pollAll(), this.pollInterval);
  }

  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  getLatest() {
    return Array.from(this.entities.values());
  }

  queryViewport(bbox, zoom) {
    // bbox = { west, south, east, north }
    if (!bbox) return this.getLatest();
    const west = Number(bbox.west || -180);
    const south = Number(bbox.south || -90);
    const east = Number(bbox.east || 180);
    const north = Number(bbox.north || 90);

    const res = [];
    for (const e of this.entities.values()) {
      if (e.latitude >= south && e.latitude <= north && e.longitude >= west && e.longitude <= east) {
        res.push(e);
      }
    }
    return res;
  }
}

module.exports = new Aggregator();
