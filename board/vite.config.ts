import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// "preview" mode builds a copy that runs from any folder, for sharing a clickable preview.
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  base: mode === 'preview' ? './' : '/',
  build: {
    chunkSizeWarningLimit: 1100, // MapLibre, loaded only when someone opens a map.
    rolldownOptions: {
      // Some hosts don't serve .mjs as JavaScript, and the map's worker is one.
      output: {
        assetFileNames: (a) =>
          `assets/[name]-[hash]${a.names[0]?.endsWith('.mjs') ? '.js' : '[extname]'}`,
      },
    },
  },
}));
