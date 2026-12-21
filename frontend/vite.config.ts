import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const modulePath = id.replaceAll("\\", "/");
          if (/\/node_modules\/(react|react-dom|scheduler)\//.test(modulePath)) return "react-vendor";
          if (/\/node_modules\/(leaflet|react-leaflet)\//.test(modulePath)) return "map-vendor";
          if (/\/node_modules\/(recharts|d3-[^/]+)\//.test(modulePath)) return "chart-vendor";
          if (/\/node_modules\/(framer-motion|motion-[^/]+)\//.test(modulePath)) return "motion-vendor";
          if (/\/node_modules\/lucide-react\//.test(modulePath)) return "icons";
        },
      },
    },
  },
  server: {
    port: 5173,
    strictPort: true,
  },
});

