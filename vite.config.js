import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Relative base, so the build works at any path (including GitHub Pages).
export default defineConfig({
  base: "./",
  plugins: [react()],
  // Set by compose.yaml; polling is how a container notices edits on Windows.
  server: process.env.WATCH_POLLING ? { watch: { usePolling: true, interval: 500 } } : {},
});
