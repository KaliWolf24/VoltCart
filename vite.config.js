import { defineConfig } from "vite";

export default defineConfig({
  base: "/VoltCart/",
  build: {
    outDir: "dist",
    assetsDir: "assets",
    emptyOutDir: true,
  },
});
