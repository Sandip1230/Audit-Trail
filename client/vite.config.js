import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: { host: true, port: 5173 },
  build: {
    // charts-vendor (recharts + its d3 deps) is ~500KB on its own — real,
    // not fixable by chunking further short of swapping the library. The
    // manualChunks split below is still worth it: app code stays a small,
    // independently cacheable chunk instead of bundled with vendor code.
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks: {
          "react-vendor": ["react", "react-dom"],
          "charts-vendor": ["recharts"],
          "maps-vendor": ["leaflet", "react-leaflet"],
        },
      },
    },
  },
});