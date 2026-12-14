import { defineConfig } from "vite";
export default defineConfig({
  server: {
    proxy: {
      "/api": "http://127.0.0.1:" + (process.env.API_PORT || "3000"),
      "/oauth2": "http://127.0.0.1:" + (process.env.API_PORT || "3000"),
      "/login/oauth2": "http://127.0.0.1:" + (process.env.API_PORT || "3000"),
    },
  },
  build: {
    assetsInlineLimit: 0,
    outDir: "../target/classes/static",
    emptyOutDir: true,
  },
});
