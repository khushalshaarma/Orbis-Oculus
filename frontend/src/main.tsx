import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';

// Diagnostic logs to help debug Cesium / Ion token issues
try {
  const hasCesium = !!(window as any).Cesium;
  const cesiumBase = (window as any).CESIUM_BASE_URL || (import.meta as any).env && (import.meta as any).env.VITE_CESIUM_BASE_URL;
  const ionToken = (import.meta as any).env && (import.meta as any).env.VITE_CESIUM_ION_TOKEN;
  console.info('Startup diagnostics: Cesium global present?', hasCesium, 'CESIUM_BASE_URL=', cesiumBase, 'Ion token present length=', ionToken ? String(ionToken).length : 0);
} catch (e) {}

const root = createRoot(document.getElementById('root')!);
root.render(<App />);
