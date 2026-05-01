import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// Keep CESIUM_BASE_URL available to Cesium at runtime
export default defineConfig({
  plugins: [react()],
  define: { CESIUM_BASE_URL: '"/cesium"' },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src')
    }
  }
});
