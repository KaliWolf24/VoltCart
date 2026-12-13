import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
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
    .map((item) => `<li><a href="/p/${esc(item.id)}.html">${esc(item.name)} · $${money(item.price)} · $${money(item.shipping)} shipping</a></li>`)
    .join("");
  const index = products.findIndex((item) => item.id === product.id);
  const prev = products[(index - 1 + products.length) % products.length];
  const next = products[(index + 1) % products.length];
  const catSlug = product.category.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const shareHref = encodeURIComponent(url);
  const shareText = encodeURIComponent(product.name);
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
    <meta property="og:image:alt" content="${esc(product.name)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(product.name)} — Voltcart" />
    <meta name="twitter:description" content="${esc(product.description)}" />
    <meta name="twitter:image" content="${image}" />
    <meta name="twitter:image:alt" content="${esc(product.name)}" />
    <link rel="preconnect" href="https://www.paypal.com" />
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
    <script type="application/ld+json">
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Voltcart", "item": "${site}/" },
          { "@type": "ListItem", "position": 2, "name": ${JSON.stringify(product.category)}, "item": "${site}/c/${catSlug}.html" },
          { "@type": "ListItem", "position": 3, "name": ${JSON.stringify(product.name)}, "item": ${JSON.stringify(url)} }
        ]
      }
    </script>
  </head>
  <body data-product-id="${product.id}" data-prev="${prev.id}" data-next="${next.id}">
    <a class="skip" href="#main">Skip to content</a>
    <div class="rail" aria-hidden="true"></div>
    <header class="nav-wrap">
      <div class="wrap nav">
        <a class="brand" href="/">Voltcart</a>
        <a href="/#floor">Shop</a>
        <button class="icon-btn" id="theme-toggle" type="button">Light</button>
      </div>
    </header>
    <main class="page-narrow" id="main">
      <nav class="crumbs" aria-label="Breadcrumb">
        <a href="/">Home</a>
        <span aria-hidden="true">/</span>
        <a href="/c/${catSlug}.html">${esc(product.category)}</a>
        <span aria-hidden="true">/</span>
        <span aria-current="page">${esc(product.name)}</span>
      </nav>
      <p class="eyebrow">${esc(product.category)}</p>
      <h1>${esc(product.name)}</h1>
      <div class="product-stage">
        <button class="zoom-open" id="zoom-open" type="button" aria-label="Enlarge photo of ${esc(product.name)}">
          <img src="/${esc(product.image)}" alt="${esc(product.name)}" width="800" height="800" decoding="async" />
        </button>
      </div>
      <p class="sheet-name">$${money(product.price)} · $${money(product.shipping)} shipping</p>
      <p>${esc(product.description)}</p>
      <h2>Specs</h2>
      <ul>${specs}</ul>
      <p>Ships in ${esc(product.lead)} days after payment. That window is handling time before a carrier takes the parcel, not a promised arrival date. Unopened items can be returned within 30 days of delivery.</p>
      <p><a href="/shipping.html">Shipping and returns</a> · <a href="/help.html">Order help</a></p>
      <label for="variant">Option</label>
      <select id="variant">${options}</select>
      <label for="qty">Quantity</label>
      <input id="qty" type="number" min="1" max="9" value="1" inputmode="numeric" />
      <p id="buy-total" class="sheet-name"></p>
      <p><button class="btn" id="add-bag" type="button">Add to bag</button></p>
      <div id="paypal-slot"></div>
      <p id="pay-note" class="fine" role="status"></p>
      <div class="share-row">
        <a href="https://twitter.com/intent/tweet?text=${shareText}&amp;url=${shareHref}">X</a>
        <a href="https://www.facebook.com/sharer/sharer.php?u=${shareHref}">Facebook</a>
        <a href="https://www.snapchat.com/share?link=${shareHref}">Snapchat</a>
        <a href="https://t.me/share/url?url=${shareHref}&amp;text=${shareText}">Telegram</a>
        <button type="button" id="copy-link">Copy link</button>
      </div>
      <div id="reviews"></div>
      <p><a href="/review.html?p=${product.id}">Review this product</a></p>
      <h2>You may also like</h2>
      <ul>${also}</ul>
    </main>
    <div class="sticky-buy">
      <p id="sticky-total"></p>
      <button class="btn" id="sticky-add" type="button">Add to bag</button>
    </div>
    <dialog id="zoom" aria-label="Enlarged photo">
      <button type="button" id="zoom-close">Close</button>
      <img id="zoom-img" src="/${esc(product.image)}" alt="${esc(product.name)}" width="800" height="800" />
      <p class="fine">Swipe or use the arrow keys for the next product.</p>
    </dialog>
    <script type="module" src="/src/theme.js"></script>
    <script type="module" src="/src/product-page.js"></script>
  </body>
</html>
`;
}

function slug(value) {
  return String(value).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function chrome(title, description, canonicalPath, body) {
  const url = `${site}${canonicalPath}`;
  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="google-site-verification" content="V4rc7y6ucjspxinvnm9-tlhssmsJvUObcBPPnvQndJg" />
    <title>${esc(title)} — Voltcart</title>
    <meta name="description" content="${esc(description)}" />
    <meta name="robots" content="index, follow" />
    <link rel="canonical" href="${url}" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${esc(title)} — Voltcart" />
    <meta property="og:description" content="${esc(description)}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${site}/og.png" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(title)} — Voltcart" />
    <meta name="twitter:description" content="${esc(description)}" />
    <meta name="twitter:image" content="${site}/og.png" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="stylesheet" href="/src/styles.css" />
  </head>
  <body>
    <a class="skip" href="#main">Skip to content</a>
    <div class="rail" aria-hidden="true"></div>
    <header class="nav-wrap">
      <div class="wrap nav">
        <a class="brand" href="/">Voltcart</a>
        <a href="/#floor">Shop</a>
        <button class="icon-btn" id="theme-toggle" type="button">Light</button>
      </div>
    </header>
    <main class="page-narrow" id="main">
      ${body}
      <p><a href="/">Back to the floor</a> · <a href="/contact.html">Contact</a></p>
    </main>
    <script type="module" src="/src/theme.js"></script>
  </body>
</html>
`;
}

function cards(list) {
  return `<ul class="listing">${list
    .map(
      (item) => `<li><a href="/p/${esc(item.id)}.html"><img src="/${esc(item.image)}" alt="" width="72" height="72" loading="lazy" decoding="async" /><span><strong>${esc(item.name)}</strong><br />$${money(item.price)} · $${money(item.shipping)} shipping · Ships in ${esc(item.lead)} days</span></a></li>`,
    )
    .join("")}</ul>`;
}

mkdirSync(resolve(root, "p"), { recursive: true });
mkdirSync(resolve(root, "c"), { recursive: true });
mkdirSync(resolve(root, "g"), { recursive: true });
for (const product of products) {
  writeFileSync(resolve(root, "p", `${product.id}.html`), page(product));
}

const categories = [...new Set(products.map((item) => item.category))];
for (const category of categories) {
  const list = products.filter((item) => item.category === category);
  const path = `/c/${slug(category)}.html`;
  writeFileSync(
    resolve(root, path.slice(1)),
    chrome(
      category,
      `${category} products at Voltcart, with the catalog price and shipping.`,
      path,
      `<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> <span aria-current="page">${esc(category)}</span></nav><p class="eyebrow">Category</p><h1>${esc(category)}</h1><p>${list.length} products. Shipping is charged once per unit.</p>${cards(list)}`,
    ),
  );
}

const groups = [
  ["desk", "For the desk", (item) => (item.collections || []).includes("desk")],
  ["travel", "For travel", (item) => (item.collections || []).includes("travel")],
  ["stocking", "Stocking stuffers", (item) => (item.collections || []).includes("stocking")],
  ["under-15", "Under $15", (item) => Number(item.price) < 15],
  ["under-25", "Under $25", (item) => Number(item.price) < 25],
];
for (const [id, title, test] of groups) {
  const list = products.filter(test);
  const path = `/g/${id}.html`;
  writeFileSync(
    resolve(root, path.slice(1)),
    chrome(title, `${title} at Voltcart.`, path, `<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> <span aria-current="page">${esc(title)}</span></nav><p class="eyebrow">Collection</p><h1>${esc(title)}</h1><p>Prices are the catalog price. Shipping is listed beside each product.</p>${cards(list)}`),
  );
}

writeFileSync(
  resolve(root, "faq.html"),
  chrome(
    "FAQ",
    "Answers about paying, shipping, and returns at Voltcart.",
    "/faq.html",
    `<p class="eyebrow">FAQ</p><h1>Straight answers.</h1>
    <h2>Is Voltcart selling these products?</h2><p>Yes. Checkout takes PayPal, Venmo, or a debit or credit card.</p>
    <h2>How do I pay?</h2><p>Pay with Venmo, PayPal, or a debit or credit card. Shipping is added for each item.</p>
    <h2>Are the prices real?</h2><p>Yes. The card price plus that item's shipping fee is what PayPal charges.</p>
    <h2>How long does shipping take?</h2><p>Each product shows a handling window, such as Ships in 8–14 days. That is the time before a carrier takes the parcel, not a guaranteed delivery date.</p>
    <h2>How do I track an order?</h2><p>When a tracking number is available, PayPal sends it. This site does not keep a separate tracking page. See <a href="/help.html">order help</a>.</p>
    <h2>Can I return an item?</h2><p>Unopened items can be returned within 30 days of delivery. Write through the contact page and wait for the return address.</p>`,
  ),
);
writeFileSync(
  resolve(root, "about.html"),
  chrome(
    "About",
    "Voltcart is a small independent store for gadgets and gifts.",
    "/about.html",
    `<p class="eyebrow">About</p><h1>A small independent store.</h1><p>Voltcart sells gadgets and gifts. You pay with Venmo, PayPal, or a card. Orders are fulfilled from the payment in the PayPal account.</p><p>The catalog price and the shipping fee are both shown before you pay.</p>`,
  ),
);
writeFileSync(
  resolve(root, "help.html"),
  chrome(
    "Order help",
    "How Voltcart orders and tracking work after you pay with PayPal.",
    "/help.html",
    `<p class="eyebrow">Orders</p><h1>Order help.</h1><p>After you pay, PayPal shows an order ID on this site and in your PayPal account. Keep that ID.</p><p>Tracking, when a carrier number exists, arrives through PayPal. This site does not store a separate tracking inbox.</p><p>The Ships in line on a product is handling time before a carrier takes the parcel. It is not a promised arrival date.</p><p>For a question about a paid order, write <a href="mailto:ktbug2024@gmail.com">ktbug2024@gmail.com</a> or use the <a href="/contact.html">contact page</a>, and include the PayPal order ID.</p>`,
  ),
);

const indexPath = resolve(root, "index.html");
const indexHtml = readFileSync(indexPath, "utf8");
const itemList = products
  .map(
    (item, position) =>
      `          { "@type": "ListItem", "position": ${position + 1}, "name": ${JSON.stringify(item.name)}, "description": "$${money(item.price)} plus $${money(item.shipping)} shipping" }`,
  )
  .join(",\n");
const nextIndex = indexHtml.replace(/"itemListElement": \[[\s\S]*?\n        \]/, `"itemListElement": [\n${itemList}\n        ]`);
if (nextIndex === indexHtml) throw new Error("catalog list was not updated");
writeFileSync(indexPath, nextIndex);

const staticPages = [
  ["/", "weekly", "1.0"],
  ["/tools.html", "weekly", "0.8"],
  ["/privacy.html", "yearly", "0.3"],
  ["/terms.html", "yearly", "0.3"],
  ["/shipping.html", "yearly", "0.3"],
  ["/contact.html", "yearly", "0.3"],
  ["/review.html", "yearly", "0.4"],
  ["/faq.html", "yearly", "0.5"],
  ["/about.html", "yearly", "0.5"],
  ["/help.html", "yearly", "0.5"],
  ["/custom.html", "monthly", "0.6"],
  ["/services.html", "monthly", "0.6"],
  ...categories.map((category) => [`/c/${slug(category)}.html`, "weekly", "0.6"]),
  ...groups.map(([id]) => [`/g/${id}.html`, "weekly", "0.6"]),
];
const urls = [
  ...staticPages.map(([path, freq, priority]) => `  <url><loc>${site}${path === "/" ? "/" : path}</loc><lastmod>2026-12-12</lastmod><changefreq>${freq}</changefreq><priority>${priority}</priority></url>`),
  ...products.map((product) => `  <url><loc>${site}/p/${product.id}.html</loc><lastmod>2026-12-12</lastmod><changefreq>weekly</changefreq><priority>0.7</priority></url>`),
];
writeFileSync(
  resolve(root, "public/sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`,
);
console.log(`wrote ${products.length} product pages and ${categories.length + groups.length} collection pages`);
