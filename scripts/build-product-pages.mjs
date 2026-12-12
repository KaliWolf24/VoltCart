import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import products from "../src/products.json" with { type: "json" };
import reviews from "../src/reviews.json" with { type: "json" };

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const site = "https://kaliwolf24.github.io/VoltCart";

function money(amount) {
  return Number(amount).toFixed(2);
}

function esc(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function related(product) {
  const others = products.filter((item) => item.id !== product.id);
  const same = others.filter((item) => item.category === product.category);
  const rest = others.filter((item) => item.category !== product.category);
  return [...same, ...rest].slice(0, 3);
}

function page(product) {
  const url = `${site}/p/${product.id}.html`;
  const image = `${site}/${product.image}`;
  const availability = product.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock";
  const productReviews = (Array.isArray(reviews) ? reviews : []).filter(
    (review) => review && review.product_id === product.id && review.verified === true && Number(review.rating) >= 1 && Number(review.rating) <= 5,
  );
  const ratingJson = productReviews.length
    ? `,
        "aggregateRating": {
          "@type": "AggregateRating",
          "ratingValue": "${(productReviews.reduce((sum, review) => sum + Number(review.rating), 0) / productReviews.length).toFixed(1)}",
          "reviewCount": "${productReviews.length}",
          "bestRating": "5",
          "worstRating": "1"
        },
        "review": ${JSON.stringify(productReviews.map((review) => ({
          "@type": "Review",
          author: { "@type": "Person", name: review.name },
          datePublished: review.date,
          reviewBody: review.text,
          reviewRating: { "@type": "Rating", ratingValue: String(review.rating), bestRating: "5", worstRating: "1" },
        })))}`
    : "";
  const specs = (product.specs || []).map((spec) => `<li>${esc(spec)}</li>`).join("");
  const options = product.variants
    .map((variant) => `<option value="${esc(variant.id)}"${variant.inStock ? "" : " disabled"}>${esc(variant.name)}${variant.inStock ? "" : " — sold out"}</option>`)
    .join("");
  const also = related(product)
    .map((item) => `<li><a href="/p/${esc(item.id)}.html">${esc(item.name)} · $${money(item.price)}</a></li>`)
    .join("");
  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="google-site-verification" content="V4rc7y6ucjspxinvnm9-tlhssmsJvUObcBPPnvQndJg" />
    <title>${esc(product.name)} — Voltcart</title>
    <meta name="description" content="${esc(product.description)} $${money(product.price)} plus $${money(product.shipping)} shipping." />
    <meta name="robots" content="index, follow" />
    <link rel="canonical" href="${url}" />
    <meta property="og:type" content="product" />
    <meta property="og:title" content="${esc(product.name)} — Voltcart" />
    <meta property="og:description" content="${esc(product.description)}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${image}" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="stylesheet" href="/src/styles.css" />
    <script type="application/ld+json">
      {
        "@context": "https://schema.org",
        "@type": "Product",
        "name": ${JSON.stringify(product.name)},
        "description": ${JSON.stringify(product.description)},
        "image": ${JSON.stringify(image)},
        "offers": {
          "@type": "Offer",
          "priceCurrency": "USD",
          "price": "${money(product.price)}",
          "availability": "${availability}",
          "url": ${JSON.stringify(url)}
        }${ratingJson}
      }
    </script>
  </head>
  <body data-product-id="${product.id}">
    <div class="rail" aria-hidden="true"></div>
    <header class="nav-wrap">
      <div class="wrap nav">
        <a class="brand" href="/">Voltcart</a>
        <a href="/#floor">Shop</a>
        <button class="icon-btn" id="theme-toggle" type="button">Light</button>
      </div>
    </header>
    <main class="page-narrow">
      <p class="eyebrow">${esc(product.category)}</p>
      <h1>${esc(product.name)}</h1>
      <img src="/${esc(product.image)}" alt="${esc(product.name)}" width="400" height="400" decoding="async" />
      <p class="sheet-name">$${money(product.price)} · $${money(product.shipping)} shipping</p>
      <p>${esc(product.description)}</p>
      <h2>Specs</h2>
      <ul>${specs}</ul>
      <p>Ships in ${esc(product.lead)} days after payment. That window is handling time before a carrier takes the parcel, not a promised arrival date. Unopened items can be returned within 30 days of delivery.</p>
      <p><a href="/shipping.html">Shipping and returns</a></p>
      <label for="variant">Option</label>
      <select id="variant">${options}</select>
      <p><button class="btn" id="add-bag" type="button">Add to bag</button></p>
      <div id="reviews"></div>
      <p><a href="/review.html?p=${product.id}">Review this product</a></p>
      <h2>You may also like</h2>
      <ul>${also}</ul>
    </main>
    <script type="module" src="/src/theme.js"></script>
    <script type="module" src="/src/product-page.js"></script>
  </body>
</html>
`;
}

mkdirSync(resolve(root, "p"), { recursive: true });
for (const product of products) {
  writeFileSync(resolve(root, "p", `${product.id}.html`), page(product));
}

const staticPages = [
  ["/", "weekly", "1.0"],
  ["/tools.html", "weekly", "0.8"],
  ["/privacy.html", "yearly", "0.3"],
  ["/terms.html", "yearly", "0.3"],
  ["/shipping.html", "yearly", "0.3"],
  ["/contact.html", "yearly", "0.3"],
  ["/review.html", "yearly", "0.4"],
];
const urls = [
  ...staticPages.map(([path, freq, priority]) => `  <url><loc>${site}${path === "/" ? "/" : path}</loc><lastmod>2026-12-12</lastmod><changefreq>${freq}</changefreq><priority>${priority}</priority></url>`),
  ...products.map((product) => `  <url><loc>${site}/p/${product.id}.html</loc><lastmod>2026-12-12</lastmod><changefreq>weekly</changefreq><priority>0.7</priority></url>`),
];
writeFileSync(
  resolve(root, "public/sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`,
);
console.log(`wrote ${products.length} product pages`);
