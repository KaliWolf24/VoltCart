import { defineConfig } from "vite";
import { resolve } from "node:path";

export default defineConfig({
  base: "/VoltCart/",
  build: {
    outDir: "dist",
    assetsDir: "assets",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve("index.html"),
        privacy: resolve("privacy.html"),
        terms: resolve("terms.html"),
        shipping: resolve("shipping.html"),
        contact: resolve("contact.html"),
        tools: resolve("tools.html"),
        notfound: resolve("404.html"),
      },
    },
  },
});
