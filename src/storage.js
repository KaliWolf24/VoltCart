export const keys = {
  waitlist: "voltcart-waitlist",
  cart: "voltcart-cart",
  wish: "voltcart-wish",
  recent: "voltcart-recent",
  orders: "voltcart-orders",
  note: "voltcart-note",
  phone: "voltcart-phone",
  promo: "voltcart-promo",
  theme: "voltcart-theme",
  type: "voltcart-type",
  currency: "voltcart-currency",
  deal: "voltcart-deal-hide",
  news: "voltcart-news-hide",
  compare: "voltcart-compare",
};

export function readJSON(key, fallback) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || "");
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export function writeJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function readWaitlist() {
  const parsed = readJSON(keys.waitlist, []);
  return Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string") : [];
}

export function track(event, detail = {}) {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event, ...detail });
}
