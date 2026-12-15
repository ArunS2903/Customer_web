import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * The dev server runs on 5175, which keeps the three browser-facing pieces on
 * distinct ports: Vite's default 5173 is taken by other tooling (see the note
 * in `admin-travels/vite.config.js`), and the admin panel owns 5174.
 *
 * `strictPort` makes a clash fail loudly instead of silently moving to a port
 * the backend's CORS policy would then reject - a failure that looks like a
 * broken API rather than a taken port.
 *
 * This origin has to appear in the backend's `CORS_ORIGINS`.
 */
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5175,
    strictPort: true,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
