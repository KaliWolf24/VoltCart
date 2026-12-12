# Voltcart

Marketing storefront for **Voltcart**, an AI dropshipping floor. Vite builds a static site into `dist/`.

The look is the Voltage Floor: near-black ink, a volt-lime rail, Fraunces headlines, and original SVG product art. Catalog names, signals, and prices are examples. Nothing is for sale.

The site is built for GitHub project pages at [https://kaliwolf24.github.io/VoltCart/](https://kaliwolf24.github.io/VoltCart/). Asset paths use the `/VoltCart/` base. [UPGRADES.md](UPGRADES.md) lists the 69 demo improvements. Cart, wishlist, and the waitlist stay in the browser.

## Scripts

```bash
npm install
npm run dev
npm run build
npm run preview
```

With the GitHub Pages base, local URLs include the prefix: `http://127.0.0.1:5173/VoltCart/`.

`npm run build` writes the static site to `dist/`.

## Early access

The waitlist forms store emails in `localStorage` under `voltcart-waitlist`. Nothing is posted to a server. With JavaScript off, the page still renders.

## GitHub Pages

[`.github/workflows/pages.yml`](.github/workflows/pages.yml) builds on every push to `main` and deploys with GitHub Actions.

In the repo, open **Settings → Pages → Build and deployment** and set **Source** to **GitHub Actions**. The first successful workflow run publishes `https://kaliwolf24.github.io/VoltCart/`.

## Other hosts

`netlify.toml` and `vercel.json` are included. This project’s Vite `base` is `/VoltCart/`, so a root host such as Vercel or Netlify will request assets under that prefix. For a root deploy, set `base` to `/` in `vite.config.js` and rebuild.
