import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Dev server proxies API + static structure files to Django (port 8000),
// so the SPA runs same-origin and needs no CORS.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": "http://localhost:8000",
      "/static": "http://localhost:8000",
    },
  },
});
