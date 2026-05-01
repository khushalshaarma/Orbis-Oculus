import React, { useState } from 'react';
import useStore from '../store';

export default function Controls() {
  const count = useStore((s) => Object.keys(s.entities).length);
  const [q, setQ] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  async function doSearch() {
    if (!q || q.trim().length < 2) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(q)}&limit=6`);
      const data = await res.json();
      setResults(Array.isArray(data) ? data : []);
    } catch (err) {
      console.warn('geocode failed', err);
      setResults([]);
    } finally {
      setLoading(false);
    }
  }

  function flyTo(r: any) {
    const viewer = (window as any).WV_VIEWER;
    const Cesium = (window as any).Cesium;
    const lat = Number(r.lat || (r.boundingbox ? (Number(r.boundingbox[0]) + Number(r.boundingbox[1])) / 2 : 0));
    const lon = Number(r.lon || (r.boundingbox ? (Number(r.boundingbox[2]) + Number(r.boundingbox[3])) / 2 : 0));
    // estimate height by bounding box size (degrees -> meters approx)
    const areaMeters = r.boundingbox ? Math.abs(Number(r.boundingbox[0]) - Number(r.boundingbox[1])) * 111000 : 5000;
    const height = Math.max(500, Math.min(200000, areaMeters * 2));
    if (viewer && Cesium) {
      try {
        viewer.camera.flyTo({ destination: Cesium.Cartesian3.fromDegrees(lon, lat, height) });
      } catch (e) {
        try { viewer.camera.setView({ destination: Cesium.Cartesian3.fromDegrees(lon, lat, height) }); } catch (err) {}
      }
    } else {
      alert('Map not ready yet — try again in a moment');
    }
  }

  return (
    <div className="controls">
      <div style={{ fontWeight: 700, marginBottom: 8 }}>WorldView</div>
      <div>Entities: {count}</div>

      <div style={{ marginTop: 8, fontSize: 13 }}>
        Data: earthquakes, satellites, vehicles, cameras (live)
      </div>

      <div style={{ marginTop: 10 }}>
        <input
          placeholder="Search city, address (press Enter)"
          value={q}
          onChange={(e) => setQ((e.target as HTMLInputElement).value)}
          onKeyDown={(e) => { if ((e as any).key === 'Enter') doSearch(); }}
          style={{ width: '100%', padding: 6, borderRadius: 6, border: '1px solid rgba(255,255,255,0.12)', background: 'rgba(255,255,255,0.04)', color: '#fff' }}
        />
        <div style={{ marginTop: 6 }}>
          <button onClick={() => doSearch()} disabled={loading} style={{ padding: '6px 8px', borderRadius: 6 }}>
            {loading ? 'Searching...' : 'Search'}
          </button>
        </div>

        {results && results.length > 0 && (
          <div style={{ marginTop: 8, maxHeight: 200, overflowY: 'auto' }}>
            {results.map((r, i) => (
              <div key={i} style={{ padding: 6, borderBottom: '1px dashed rgba(255,255,255,0.06)', cursor: 'pointer' }} onClick={() => flyTo(r)}>
                <div style={{ fontSize: 13 }}>{r.display_name || r.displayName || `${r.lat},${r.lon}`}</div>
                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.6)' }}>{r.type || r.class}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
