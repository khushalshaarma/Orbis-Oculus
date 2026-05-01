orbis-oculus — Real-time Globe
=================================

A realtime, Cesium + React globe with a small Node.js aggregator backend (Socket.IO). It streams unified geo-entities (earthquakes, satellites, vehicles, traffic, live cameras, weather) to the frontend and renders them on a Cesium globe with satellite imagery, cloud/traffic overlays, and optional 3D buildings.

This README explains how to run the project locally, what environment variables are required, and quick tips for common tasks (Cesium assets, secrets, geocoding/search).

Quick start
-----------

- Prerequisites: Node.js (>=18 recommended) and npm.
- Two services to run: backend (api + sockets + adapters) and frontend (Vite + Cesium UI).

Backend

1. cd backend
2. npm install
3. Create `backend/.env` (you can copy `backend/.env.example`) and set keys (see "Environment" below).
4. npm run dev    # or `npm start` for production mode

Frontend

1. cd frontend
2. npm install
3. Create `frontend/.env` with any VITE_* variables you need (see "Environment" below).
4. npm run copy-cesium   # copies Cesium static assets into public/cesium
5. npm run dev

Open the Vite URL (usually http://localhost:5173) after both services are up.

Important endpoints
-------------------

- Backend health: `GET /api/health` (`backend/routes/index.js`)
- Latest entities (json): `GET /api/entities`
- Windy debug (webcams): `GET /api/debug/windy`
- OpenWeather cloud tiles (proxied): `GET /api/tiles/openweather/:z/:x/:y.png`
- Geocode (Nominatim proxy used by the frontend search): `GET /api/geocode?q=London`

Environment variables
---------------------

Backend (.env)

- PORT (default: 3000)
- WINDY_API_KEY — (optional) Windy Webcams API key (v3 header `x-windy-api-key`)
- OPENWEATHER_KEY — (optional) OpenWeather map tiles key (used for cloud overlay)
- USGS_URL — optional override for earthquake feed
- POLL_INTERVAL — aggregator poll interval (ms)
- MAX_ENTITIES — maximum entities to keep in memory
- CORS_ORIGIN — allowed origin for sockets (use `*` for local testing)

Frontend (frontend/.env)

- VITE_API_URL — e.g. `http://localhost:3000` (Socket.IO base URL)
- VITE_CESIUM_ION_TOKEN — optional Cesium Ion token (enables Cesium World Imagery & terrain)
- VITE_CESIUM_ION_BUILDINGS_ASSET — optional numeric Ion asset id to load a 3D buildings tileset
- VITE_TOMTOM_KEY — optional TomTom key (currently used directly for traffic tiles; consider proxying)

Files of interest
-----------------

- `backend/server.js` — starts aggregator and sockets
- `backend/services/aggregator.js` — polling, merging, and max-entity eviction logic
- `backend/adapters/` — data adapters (USGS, weather, simTraffic, liveCameras etc.)
- `backend/routes/index.js` — API routes and proxies (`/api/tiles` and `/api/debug/windy`, added `/api/geocode`)
- `frontend/src/components/Globe.tsx` — Cesium viewer setup, imagery providers, cloud/traffic layers, 3D buildings loader
- `frontend/scripts/copy-cesium-assets.js` — copies Cesium static files into `frontend/public/cesium`

Cesium assets and 3D buildings
-----------------------------

- The project ships a script to copy Cesium runtime assets into `frontend/public/cesium`. Run `npm run copy-cesium` in `frontend` before starting Vite.
- If you provide `VITE_CESIUM_ION_TOKEN` the app will prefer Cesium World Imagery and may enable terrain.
- To show high-quality 3D building data you need a Cesium Ion tileset asset id — set `VITE_CESIUM_ION_BUILDINGS_ASSET` to the numeric asset ID.
- If you do not have Ion assets, consider enabling/opening the OSM 3D-buildings fallback (future task) to get vectorized building geometry.
