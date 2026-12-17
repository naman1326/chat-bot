import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true, // Fail if 5173 is in use
    proxy: {
      "/api/copilotkit": {
        target: "http://localhost:8200",
        changeOrigin: true,
      },
    },
  },
});