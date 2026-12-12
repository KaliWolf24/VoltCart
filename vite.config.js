import { defineConfig } from "vite";
import { resolve } from "node:path";
import products from "./src/products.json" with { type: "json" };

const productPages = Object.fromEntries(products.map((product) => [product.id, resolve(`p/${product.id}.html`)]));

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
        review: resolve("review.html"),
        tools: resolve("tools.html"),
        notfound: resolve("404.html"),
        ...productPages,
      },
    },
  },
});
