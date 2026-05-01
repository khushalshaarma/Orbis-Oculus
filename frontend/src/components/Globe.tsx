import React, { useEffect, useRef, useState } from 'react';
import useStore, { WVEntity } from '../store';

// Avoid static import to prevent type/module resolution issues in editors.
// At runtime Cesium should be available (bundled or via global). Use `any` to keep TS happy.
const Cesium: any = (typeof window !== 'undefined' && (window as any).Cesium) || undefined;

// Make sure Cesium static assets are reachable at CESIUM_BASE_URL
// (Vite config sets CESIUM_BASE_URL = '/cesium')
// Ion token optional via VITE_CESIUM_ION_TOKEN
const ionToken = ((import.meta as any).env && (import.meta as any).env.VITE_CESIUM_ION_TOKEN) as string | undefined;
if (ionToken) {
  (Cesium as any).Ion.defaultAccessToken = ionToken;
}

export default function Globe() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewerRef = useRef<any | null>(null);
  const entities = useStore((s) => s.getArray());
  const [popup, setPopup] = useState<{ url: string; title?: string } | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    try { containerRef.current.style.touchAction = 'none'; } catch (e) {}

    // Ensure Cesium Ion token is applied before creating terrain/imagery
    const ion = ((import.meta as any).env && (import.meta as any).env.VITE_CESIUM_ION_TOKEN) as string | undefined;
    if (ion && Cesium && Cesium.Ion) {
      try { Cesium.Ion.defaultAccessToken = ion; } catch (e) {}
    }

    // Choose imagery provider: Cesium World Imagery when token present, otherwise OSM
    let imageryProvider: any;
    try {
      if (ion && Cesium && typeof Cesium.createWorldImagery === 'function') {
        imageryProvider = Cesium.createWorldImagery();
      }
    } catch (err) {
      imageryProvider = undefined;
    }
    if (!imageryProvider) {
      // Prefer Esri World Imagery for satellite-like view (broadly available)
      try {
        imageryProvider = new (Cesium && Cesium.UrlTemplateImageryProvider ? Cesium.UrlTemplateImageryProvider : (window as any).Cesium.UrlTemplateImageryProvider)({
          url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
          maximumLevel: 19
        });
      } catch (err) {
        imageryProvider = new Cesium.OpenStreetMapImageryProvider({ url: 'https://a.tile.openstreetmap.org/' });
      }
    }

    // Terrain only if ion token present
    let terrainProvider: any = undefined;
    try {
      if (ion && Cesium && typeof Cesium.createWorldTerrain === 'function') {
        terrainProvider = Cesium.createWorldTerrain({ requestWaterMask: true });
      }
    } catch (err) {
      terrainProvider = undefined;
    }

    // initialize Cesium viewer
    const viewer = new Cesium.Viewer(containerRef.current, {
      imageryProvider,
      baseLayerPicker: false,
      timeline: false,
      animation: false,
      infoBox: false,
      selectionIndicator: false,
      navigationHelpButton: false,
      sceneModePicker: false,
      terrainProvider,
      terrainExaggeration: 1.0
    });
    viewerRef.current = viewer;
    // expose viewer globally for simple UI actions (search/flyTo) from Controls
    try { (window as any).WV_VIEWER = viewer; } catch (e) {}

    // Day/night realism
    viewer.scene.globe.enableLighting = true;
    viewer.scene.globe.dynamicAtmosphereLighting = true;
    viewer.scene.globe.dynamicAtmosphereLightingFromSun = true;
    viewer.clock.shouldAnimate = true;
    viewer.clock.clockStep = Cesium.ClockStep.SYSTEM_CLOCK;
    viewer.clock.multiplier = 1;

    // Improve touch / trackpad / pinch behavior so users can smoothly zoom in/out
    try {
      const controller = viewer.scene.screenSpaceCameraController;
      // Ensure zoom/rotate/translate/tilt are allowed
      controller.enableZoom = true;
      controller.enableRotate = true;
      controller.enableTranslate = true;
      controller.enableTilt = true;
      // Accept wheel + pinch gestures for zooming (pinch supports touchpads / mobile)
      controller.zoomEventTypes = [Cesium.CameraEventType.WHEEL, Cesium.CameraEventType.PINCH];
      // Tweak inertia for nicer feel (0 = no inertia)
      controller.inertiaTranslate = 0.9;
      controller.inertiaSpin = 0.9;
      controller.inertiaZoom = 0.8;
      // Allow camera to zoom closer to the surface for street-level views
      try { controller.minimumZoomDistance = 1.0; } catch (e) {}
    } catch (e) {}

    // High quality zoom defaults
    viewer.scene.globe.maximumScreenSpaceError = 0.5;
    // Cesium uses settings on the scene/globe for cache/tile tuning
    try { viewer.scene.globe.tileCacheSize = 3000; } catch (e) {}

    // Night city lights layer
    const nightProvider = new (Cesium && Cesium.UrlTemplateImageryProvider ? Cesium.UrlTemplateImageryProvider : (window as any).Cesium && (window as any).Cesium.UrlTemplateImageryProvider)({
      url: 'https://tiles.stadiamaps.com/tiles/alidade_smooth_dark/{z}/{x}/{y}.png',
      credit: 'Stadia Maps'
    });
    const nightLayer = viewer.imageryLayers.addImageryProvider(nightProvider);
    nightLayer.alpha = 0.0;

    // Cloud layer (OpenWeather tiles) - server key is required but tiles can be requested from frontend
    // Use VITE_CESIUM_BASE_URL or env-less tile URL; users should replace {OPENWEATHER_KEY} in .env
    // Use backend tile proxy to avoid exposing API key in frontend
    const cloudUrl = `${window.location.origin}/api/tiles/openweather/{z}/{x}/{y}.png`;
    const cloudProvider = new (Cesium && Cesium.UrlTemplateImageryProvider ? Cesium.UrlTemplateImageryProvider : (window as any).Cesium && (window as any).Cesium.UrlTemplateImageryProvider)({
      url: cloudUrl,
      maximumLevel: 19
    });
    const cloudLayer = viewer.imageryLayers.addImageryProvider(cloudProvider);
    cloudLayer.alpha = 0.4;

    // Traffic overlay (TomTom) - use backend proxy or direct key via VITE_TOMTOM_KEY
    const tomtomKey = ((import.meta as any).env && (import.meta as any).env.VITE_TOMTOM_KEY) || '';
    const trafficUrl = tomtomKey ? `https://api.tomtom.com/traffic/map/4/tile/flow/relative/{z}/{x}/{y}.png?key=${tomtomKey}` : null;
    let trafficLayer: any = null;
    try {
      if (trafficUrl) {
        const trafficProvider = new (Cesium && Cesium.UrlTemplateImageryProvider ? Cesium.UrlTemplateImageryProvider : (window as any).Cesium && (window as any).Cesium.UrlTemplateImageryProvider)({
          url: trafficUrl,
          maximumLevel: 19
        });
        trafficLayer = viewer.imageryLayers.addImageryProvider(trafficProvider);
        trafficLayer.alpha = 0.7;
        trafficLayer.show = true;
      }
    } catch (e) {}

    // Animate clouds alpha and simulate gentle movement
    const cloudAnim = () => {
      try {
        const t = Date.now() * 0.00005;
        cloudLayer.alpha = 0.3 + Math.sin(t) * 0.1;
        // simulate movement by shifting imagery layer's hue rotation via alpha hack (tilingScheme is read-only in many builds)
        const vp = cloudLayer.imageryProvider;
        if (vp && vp.tilingScheme && vp.tilingScheme.rectangle) {
          // shifting rectangle is not safe; instead, rely on alpha pulsation as lightweight wind effect
        }
      } catch (e) {}
    };
    const preCloud = viewer.scene.preRender.addEventListener(cloudAnim as any);

    // update night blending each frame
    const preCallback = (scene: any, time: any) => {
      try {
        const sunDir = scene.light.direction;
        const camDir = viewer.camera.directionWC;
        const dot = Cesium.Cartesian3.dot(camDir, sunDir);
        const nightFactor = Math.max(0, Math.min(1, (0.2 - dot) * 2.0));
        nightLayer.alpha = nightFactor * 0.8;
      } catch (e) {
        // ignore
      }
    };
    viewer.scene.preRender.addEventListener(preCallback);

    // Glow effect (WebGL2-safe)
    try {
      const gl = (viewer.scene as any).context._gl as WebGLRenderingContext | undefined;
      if (gl && (window as any).WebGL2RenderingContext && gl instanceof (window as any).WebGL2RenderingContext) {
        const fragmentShader = `#version 300 es
        precision highp float;
        in vec2 v_textureCoordinates;
        uniform sampler2D colorTexture;
        out vec4 fragColor;
        void main() {
          vec4 c = texture(colorTexture, v_textureCoordinates);
          float lum = dot(c.rgb, vec3(0.2126,0.7152,0.0722));
          float boost = clamp((0.35 - lum) * 0.2, 0.0, 0.08);
          fragColor = vec4(min(c.rgb + vec3(boost), vec3(1.0)), c.a);
        }
        `;
        const stage = new Cesium.PostProcessStage({ fragmentShader });
        viewer.scene.postProcessStages.add(stage);
      }
    } catch (err) {
      // not critical
    }

    // click handler for camera_live
    const handler = new Cesium.ScreenSpaceEventHandler(viewer.canvas);
    handler.setInputAction((click: any) => {
      const picked = viewer.scene.pick(click.position);
      if (picked && picked.id) {
        const ent: any = picked.id;
        const t = ent.wvType || (ent.properties && ent.properties.type && ent.properties.type.getValue ? ent.properties.type.getValue() : undefined);
        const data = ent.wvData as WVEntity | undefined;
        if ((t === 'camera_live' || (data && data.type === 'camera_live')) && data && data.metadata && data.metadata.streamUrl) {
          const raw = data.metadata.streamUrl;
          const url = typeof raw === 'string' ? raw : (raw && String(raw)) || '';
          if (url) setPopup({ url, title: data.metadata.name ? String(data.metadata.name) : undefined });
        }
      }
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

    return () => {
      try {
        viewer.scene.preRender.removeEventListener(preCallback as any);
      } catch (e) {}
      try { handler.destroy(); } catch (e) {}
      try { viewer.destroy(); } catch (e) {}
      try { (window as any).WV_VIEWER = undefined; } catch (e) {}
    };
  }, []);

  // Load optional 3D buildings tileset (Cesium Ion) if the user provided an asset id
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer || !Cesium) return;
    const ion = ((import.meta as any).env && (import.meta as any).env.VITE_CESIUM_ION_TOKEN) as string | undefined;
    const buildingsAsset = ((import.meta as any).env && (import.meta as any).env.VITE_CESIUM_ION_BUILDINGS_ASSET) as string | undefined;
    if (!ion || !buildingsAsset) return;

    // Load the tileset asynchronously
    (async () => {
      try {
        Cesium.Ion.defaultAccessToken = ion;
        const id = Number(buildingsAsset);
        if (isNaN(id)) {
          console.warn('VITE_CESIUM_ION_BUILDINGS_ASSET is not a number');
          return;
        }
        console.log('Loading Cesium Ion 3D buildings tileset asset id=', id);
        const tileset = await Cesium.Cesium3DTileset.fromIonAssetId(id);
        viewer.scene.primitives.add(tileset);
        tileset.readyPromise.then(() => {
          console.log('Buildings tileset ready');
          // Optionally zoom to tileset when it becomes ready
          try { viewer.zoomTo(tileset); } catch (e) {}
        }).catch((err: any) => console.warn('Tileset readyPromise failed', String(err)));
      } catch (err) {
        console.warn('Failed to load buildings tileset', String(err));
      }
    })();
  }, []);

  // Manage entities (reuse, update)
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) return;
    const map = (viewer as any)._wvEntityMap || new Map<string, any>();
    (viewer as any)._wvEntityMap = map;

      const presentIds = new Set<string>();
      for (const e of entities) {
        if (!e || !e.id) continue;
        presentIds.add(e.id);
        const pos = Cesium.Cartesian3.fromDegrees(e.longitude, e.latitude, e.altitude || 0);
        const existing = map.get(e.id);
        if (existing) {
          // Common update
          existing.description = e.metadata && e.metadata.name ? String(e.metadata.name) : undefined;

          if (e.type === 'earthquake') {
            const mag = Number(e.metadata && e.metadata.mag) || 1;
            const size = Math.max(4, Math.min(20, mag * 4));
            existing.point = existing.point || new Cesium.PointGraphics();
            existing.point.pixelSize = size;
            const color = mag >= 5 ? Cesium.Color.RED : mag >= 3 ? Cesium.Color.ORANGE : Cesium.Color.YELLOW;
            existing.point.color = color;
            existing.position = pos;
          } else if (e.type === 'satellite') {
            existing.point = existing.point || new Cesium.PointGraphics();
            existing.point.pixelSize = 6;
            existing.point.color = Cesium.Color.LIGHTYELLOW;
            existing.position = pos;
          } else if (e.type === 'vehicle') {
            // moving vehicle: use SampledPositionProperty to smooth
            const props = (viewer as any)._wvPositionProps || new Map<string, any>();
            (viewer as any)._wvPositionProps = props;
            let prop = props.get(e.id);
            const now = Cesium.JulianDate.now();
            if (!prop) {
              prop = new Cesium.SampledPositionProperty();
              prop.addSample(now, pos);
              existing.position = prop;
              props.set(e.id, prop);
            } else {
              prop.addSample(now, pos);
            }
            // orientation from heading
            if (e.metadata && typeof e.metadata.heading !== 'undefined') {
              try {
                const heading = Cesium.Math.toRadians(e.metadata.heading || 0);
                const currentPos = prop.getValue(now) || pos;
                existing.orientation = Cesium.Transforms.headingPitchRollQuaternion(currentPos, new Cesium.HeadingPitchRoll(heading, 0, 0));
              } catch (err) {}
            }
          } else if (e.type === 'camera' || e.type === 'camera_live') {
            existing.point = existing.point || new Cesium.PointGraphics();
            existing.point.pixelSize = 8;
            existing.point.color = e.type === 'camera_live' ? Cesium.Color.LIME : Cesium.Color.WHITE;
            existing.position = pos;
          } else if (e.type === 'weather') {
            existing.label = existing.label || new Cesium.LabelGraphics();
            const desc = e.metadata && e.metadata.description ? String(e.metadata.description) : '';
            const temp = e.metadata && typeof e.metadata.temp !== 'undefined' ? String(e.metadata.temp) : '';
            existing.label.text = `${desc}\n${temp}°C`;
            existing.label.scale = 0.7;
            existing.label.showBackground = true;
            existing.position = pos;
          } else {
            // default: move point
            existing.position = pos;
          }
          (existing as any).wvType = e.type;
          (existing as any).wvData = e;
        } else {
          // create new entity
          const opts: any = {
            id: e.id,
            position: pos,
            properties: e.metadata
          };
          if (e.type === 'vehicle') {
            // use external CDN car icon to avoid missing local asset
            opts.billboard = { image: 'https://cdn-icons-png.flaticon.com/512/743/743007.png', scale: 0.06 };
            if (e.metadata && typeof e.metadata.heading !== 'undefined') {
              const h = Cesium.Math.toRadians(e.metadata.heading || 0);
              opts.orientation = Cesium.Transforms.headingPitchRollQuaternion(pos, new Cesium.HeadingPitchRoll(h, 0, 0));
            }
          }
          if (e.type === 'weather') {
            const desc = e.metadata && e.metadata.description ? String(e.metadata.description) : '';
            const temp = e.metadata && typeof e.metadata.temp !== 'undefined' ? String(e.metadata.temp) : '';
            opts.label = { text: `${desc}\n${temp}°C`, scale: 0.7, showBackground: true };
          }
        if (e.type === 'earthquake') {
          const mag = Number(e.metadata && e.metadata.mag) || 1;
          const size = Math.max(4, Math.min(20, mag * 4));
          opts.point = { pixelSize: size, color: mag >= 5 ? Cesium.Color.RED : mag >= 3 ? Cesium.Color.ORANGE : Cesium.Color.YELLOW };
        } else if (e.type === 'satellite') {
          opts.point = { pixelSize: 6, color: Cesium.Color.LIGHTYELLOW };
        } else if (e.type === 'vehicle') {
          opts.point = { pixelSize: 10, color: Cesium.Color.CORNFLOWERBLUE };
          opts.label = { text: e.metadata && e.metadata.plate ? String(e.metadata.plate) : undefined, scale: 0.7 };
        } else if (e.type === 'camera' || e.type === 'camera_live') {
          // camera icons are billboards for better visuals
          opts.billboard = {
            image: 'https://cdn-icons-png.flaticon.com/512/149/149852.png',
            scale: 0.06
          };
          opts.label = { text: e.type === 'camera_live' ? 'Live Cam' : 'Camera', font: '12px sans-serif', showBackground: true, scale: 0.6 };
        } else {
          opts.point = { pixelSize: 6, color: Cesium.Color.WHITE };
        }

        const ce = viewer.entities.add(opts);
        (ce as any).wvType = e.type;
        (ce as any).wvData = e;
        map.set(e.id, ce);
      }
    }

    // remove stale entities
    for (const k of Array.from(map.keys())) {
      if (!presentIds.has(k)) {
        const ent = map.get(k);
        try { viewer.entities.remove(ent!); } catch (err) {}
        map.delete(k);
      }
    }
  }, [entities]);

  return (
    <div style={{ width: '100%' }}>
      <div className="globe-container" ref={containerRef} />
      {popup && (
        <div className="popup-iframe">
          <div className="popup-close" onClick={() => setPopup(null)}>✕</div>
          <iframe src={popup.url as string} title={popup.title || 'Live Cam'} allowFullScreen />
        </div>
      )}
    </div>
  );
}
