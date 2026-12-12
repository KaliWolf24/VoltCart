import products from "./products.json";
import { CURRENCY, STORE_NAME } from "./config.js";

export const catalog = products;

export function findProduct(id) {
  return catalog.find((item) => item.id === id) || null;
}

export function variantOf(product, variantId) {
  if (!product?.variants?.length) return null;
  return (
    product.variants.find((item) => item.id === variantId) ||
    product.variants.find((item) => item.inStock) ||
    product.variants[0]
  );
}

export function canBuy(product, variant) {
  return Boolean(product?.inStock && variant?.inStock);
}

export function money(amount) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: CURRENCY }).format(Number(amount) || 0);
}

export function cents(amount) {
  return Math.round(Number(amount) * 100);
}

export function dollars(value) {
  return (value / 100).toFixed(2);
}

export function relatedProducts(id, limit = 3) {
  const current = findProduct(id);
  if (!current) return [];
  const others = catalog.filter((item) => item.id !== id);
  const same = others.filter((item) => item.category === current.category);
  const rest = others.filter((item) => item.category !== current.category);
  return [...same, ...rest].slice(0, limit);
}

export function productPageUrl(id) {
  return new URL(`p/${id}.html`, `${location.origin}${import.meta.env.BASE_URL}`).href;
}

export function imageUrl(product) {
  const path = String(product.image || "").replace(/^\//, "");
  return `${import.meta.env.BASE_URL}${path}`;
}

export function resolveLine(row) {
  const product = findProduct(row?.id);
  const variant = variantOf(product, row?.variantId);
  if (!product || !variant) return null;
  const qty = Math.min(9, Math.max(1, Number(row.qty) || 1));
  return {
    product,
    variant,
    qty,
    priceCents: cents(product.price),
    shipCents: cents(product.shipping),
  };
}

/** Itemized PayPal order. Totals come only from products.json. */
export function paypalOrder(rows, note = "") {
  const lines = rows.map(resolveLine).filter((line) => line && canBuy(line.product, line.variant));
  const itemTotal = lines.reduce((sum, line) => sum + line.priceCents * line.qty, 0);
  const shipping = lines.reduce((sum, line) => sum + line.shipCents * line.qty, 0);
  return {
    lines,
    itemTotal,
    shipping,
    total: itemTotal + shipping,
    order: {
      intent: "CAPTURE",
      application_context: {
        brand_name: STORE_NAME,
        shipping_preference: "GET_FROM_FILE",
        user_action: "PAY_NOW",
      },
      purchase_units: [
        {
          description: (String(note || "").trim() || STORE_NAME).slice(0, 127),
          items: lines.map((line) => ({
            name: `${line.product.name} (${line.variant.name})`.slice(0, 127),
            sku: `${line.product.id}:${line.variant.id}`.slice(0, 127),
            quantity: String(line.qty),
            category: "PHYSICAL_GOODS",
            unit_amount: { currency_code: CURRENCY, value: dollars(line.priceCents) },
          })),
          amount: {
            currency_code: CURRENCY,
            value: dollars(itemTotal + shipping),
            breakdown: {
              item_total: { currency_code: CURRENCY, value: dollars(itemTotal) },
              shipping: { currency_code: CURRENCY, value: dollars(shipping) },
            },
          },
        },
      ],
    },
  };
}

/** Gift note, plus a phone line when a product in the bag requires one. */
export function orderNote(rows, gift = "") {
  const needsPhone = (rows || []).some((row) => findProduct(row?.id)?.needsPhone);
  let phone = "";
  try {
    phone = String(localStorage.getItem("voltcart-phone") || "").trim().slice(0, 20);
  } catch {
    phone = "";
  }
  if (needsPhone && phone.replace(/\D/g, "").length < 7) {
    const error = new Error("Enter a phone number. This order needs one, and it is sent with the PayPal order.");
    error.code = "phone";
    throw error;
  }
  const parts = [];
  if (needsPhone) parts.push(`Phone ${phone}`);
  if (String(gift || "").trim()) parts.push(String(gift).trim());
  return parts.join(". ").slice(0, 127);
}

export function renderFloor() {
  const grid = document.querySelector(".floor-grid");
  if (!grid) return;
  document.querySelector(".floor-skeleton")?.remove();
  grid.replaceChildren();
  catalog.forEach((product, index) => {
    const article = document.createElement("article");
    article.className = `product reveal${index === 0 ? " feature" : ""}`;
    article.id = `p-${product.id}`;
    article.dataset.id = product.id;
    article.dataset.cat = product.category;
    article.dataset.price = String(product.price);
    article.dataset.trend = String(product.trend ?? 0);
    article.dataset.cost = String(product.cost ?? 0);
    article.dataset.lead = product.lead;
    article.dataset.blurb = product.description;
    article.dataset.shipping = String(product.shipping);
    article.dataset.name = product.name;
    article.dataset.collections = (product.collections || []).join(" ");
    article.style.setProperty("--d", `${(index % 3) * 40}ms`);

    const art = document.createElement("div");
    art.className = `product-art${product.art === "lime" ? " on-lime" : ""}`;
    if (!product.inStock) {
      const stamp = document.createElement("span");
      stamp.className = "stamp";
      stamp.textContent = "Sold out";
      art.append(stamp);
    }
    const img = document.createElement("img");
    img.src = imageUrl(product);
    img.alt = product.name;
    img.width = 400;
    img.height = 400;
    img.decoding = "async";
    img.loading = index === 0 ? "eager" : "lazy";
    art.append(img);

    const body = document.createElement("div");
    body.className = "product-body";
    const top = document.createElement("div");
    top.className = "product-top";
    const kicker = document.createElement("p");
    kicker.className = "kicker";
    kicker.textContent = product.category;
    const price = document.createElement("p");
    price.className = "price";
    price.textContent = money(product.price);
    const heading = document.createElement("h3");
    heading.textContent = product.name;
    const blurb = document.createElement("p");
    blurb.className = "blurb";
    blurb.textContent = product.description;
    top.append(kicker, price);
    body.append(top, heading, blurb);
    article.append(art, body);
    grid.append(article);
  });
}
