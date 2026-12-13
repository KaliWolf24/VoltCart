import { defineConfig } from "vite";
import { resolve } from "node:path";
import products from "./src/products.json" with { type: "json" };

const productPages = Object.fromEntries(products.map((product) => [product.id, resolve(`p/${product.id}.html`)]));
const categories = [...new Set(products.map((product) => product.category.toLowerCase().replace(/[^a-z0-9]+/g, "-")))];
const groups = ["desk", "travel", "stocking", "under-15", "under-25"];
const catalogPages = {
  ...Object.fromEntries(categories.map((id) => [`cat-${id}`, resolve(`c/${id}.html`)])),
  ...Object.fromEntries(groups.map((id) => [`group-${id}`, resolve(`g/${id}.html`)])),
};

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
        faq: resolve("faq.html"),
        about: resolve("about.html"),
        help: resolve("help.html"),
        custom: resolve("custom.html"),
        services: resolve("services.html"),
        ...productPages,
        ...catalogPages,
      },
    },
  },
});
