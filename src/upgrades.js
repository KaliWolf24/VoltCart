import { keys, readJSON, writeJSON, readWaitlist, track } from "./storage.js";
import "./theme.js";

const EUR_RATE = 0.92;
const DEAL_END = Date.parse("2026-12-20T00:00:00Z");
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function money(usd) {
  const currency = localStorage.getItem(keys.currency) === "EUR" ? "EUR" : "USD";
  if (currency === "EUR") return `€${Math.round(Number(usd) * EUR_RATE)}`;
  return `$${Number(usd)}`;
}

function marginOf(product) {
  const price = Number(product.dataset.price);
  const cost = Number(product.dataset.cost);
  if (!price) return 0;
  return Math.round((1 - cost / price) * 100);
}

function products() {
  return [...document.querySelectorAll(".floor-grid .product")];
}

function cart() {
  const parsed = readJSON(keys.cart, []);
  return Array.isArray(parsed) ? parsed.filter((row) => row && typeof row.id === "string") : [];
}

function wish() {
  const parsed = readJSON(keys.wish, []);
  return Array.isArray(parsed) ? parsed.filter((id) => typeof id === "string") : [];
}

function saveCart(rows) {
  writeJSON(keys.cart, rows);
  paintBadges();
  track("cart_update", { count: rows.reduce((sum, row) => sum + row.qty, 0) });
}

function saveWish(ids) {
  writeJSON(keys.wish, ids);
  paintBadges();
  track("wishlist_update", { count: ids.length });
}

function byId(id) {
  return document.querySelector(`.product[data-id="${CSS.escape(id)}"]`);
}

function announce(message) {
  const live = document.querySelector("#live");
  if (live) live.textContent = message;
}

function toast(message) {
  const node = document.querySelector("#toast");
  if (!node) return;
  node.textContent = message;
  node.hidden = false;
  window.clearTimeout(toast.timer);
  toast.timer = window.setTimeout(() => {
    node.hidden = true;
  }, 2400);
}

function paintBadges() {
  const rows = cart();
  const ids = wish();
  const cartCount = rows.reduce((sum, row) => sum + Number(row.qty || 0), 0);
  document.querySelectorAll("[data-cart-count]").forEach((node) => {
    node.textContent = String(cartCount);
  });
  document.querySelectorAll("[data-wish-count]").forEach((node) => {
    node.textContent = String(ids.length);
  });
  products().forEach((product) => {
    const id = product.dataset.id;
    const bag = product.querySelector('[data-act="bag"]');
    const heart = product.querySelector('[data-act="wish"]');
    const inBag = rows.some((row) => row.id === id);
    const saved = ids.includes(id);
    if (bag) {
      bag.textContent = inBag ? "In the bag" : "Bag";
      bag.setAttribute("aria-pressed", String(inBag));
    }
    if (heart) {
      heart.textContent = saved ? "Saved" : "Wish";
      heart.setAttribute("aria-pressed", String(saved));
    }
  });
}

function remember(id) {
  const recent = readJSON(keys.recent, []).filter((item) => item !== id);
  recent.unshift(id);
  writeJSON(keys.recent, recent.slice(0, 4));
  paintRecent();
}

function addToCart(id, qty = 1) {
  const rows = cart();
  const found = rows.find((row) => row.id === id);
  if (found) found.qty = Math.min(9, found.qty + qty);
  else rows.push({ id, qty: Math.min(9, qty) });
  saveCart(rows);
  const product = byId(id);
  toast(`${product?.dataset.name || "Item"} is in the example bag.`);
  announce(`${product?.dataset.name || "Item"} added to the example bag.`);
}

function setQty(id, qty) {
  let rows = cart();
  if (qty <= 0) rows = rows.filter((row) => row.id !== id);
  else rows = rows.map((row) => (row.id === id ? { ...row, qty } : row));
  saveCart(rows);
}

function toggleWish(id) {
  const ids = wish();
  const next = ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id];
  saveWish(next);
  const product = byId(id);
  const saved = next.includes(id);
  toast(saved ? `${product?.dataset.name || "Item"} saved.` : `${product?.dataset.name || "Item"} removed from the list.`);
  announce(saved ? "Saved to the wishlist in this browser." : "Removed from the wishlist.");
}

function sheet() {
  return document.querySelector("#sheet");
}

function openSheet(title, node) {
  const dialog = sheet();
  if (!dialog) return;
  document.querySelector("#sheet-title").textContent = title;
  const body = document.querySelector("#sheet-body");
  body.replaceChildren(node);
  if (!dialog.open) dialog.showModal();
}

function productNode(id) {
  const product = byId(id);
  if (!product) return document.createElement("p");
  const wrap = document.createElement("div");
  wrap.className = "sheet-product";
  const art = product.querySelector(".product-art")?.cloneNode(true);
  if (art) {
    art.classList.remove("product-art");
    art.classList.add("sheet-art");
    wrap.append(art);
  }
  const copy = document.createElement("div");
  const name = document.createElement("p");
  name.className = "sheet-name";
  name.textContent = product.dataset.name || "";
  const facts = document.createElement("p");
  facts.className = "meta-line";
  facts.textContent = `${money(product.dataset.price)} example · ${product.dataset.lead} day lane · ${marginOf(product)}% example margin · trend ${product.dataset.trend}`;
  const blurb = document.createElement("p");
  blurb.textContent = product.dataset.blurb || "";
  copy.append(name, facts, blurb);
  wrap.append(copy);
  return wrap;
}

function detailActions(id, mode) {
  const row = document.createElement("div");
  row.className = "sheet-actions";
  const bag = document.createElement("button");
  bag.type = "button";
  bag.className = "btn";
  bag.textContent = "Add to example bag";
  bag.addEventListener("click", () => addToCart(id));
  const wishBtn = document.createElement("button");
  wishBtn.type = "button";
  wishBtn.className = "btn btn-ghost";
  wishBtn.textContent = wish().includes(id) ? "Saved" : "Wish";
  wishBtn.addEventListener("click", () => {
    toggleWish(id);
    wishBtn.textContent = wish().includes(id) ? "Saved" : "Wish";
  });
  row.append(bag, wishBtn);
  if (mode === "detail") {
    const compare = document.createElement("button");
    compare.type = "button";
    compare.className = "btn btn-ghost";
    compare.textContent = "Compare";
    compare.addEventListener("click", () => addCompare(id));
    const copy = document.createElement("button");
    copy.type = "button";
    copy.className = "btn btn-ghost";
    copy.textContent = "Copy link";
    copy.addEventListener("click", async () => {
      const url = `${location.origin}${location.pathname}#p-${id}`;
      try {
        await navigator.clipboard.writeText(url);
        toast("Link copied.");
      } catch {
        toast(url);
      }
    });
    const share = document.createElement("button");
    share.type = "button";
    share.className = "btn btn-ghost";
    share.textContent = "Share";
    share.addEventListener("click", async () => {
      const url = `${location.origin}${location.pathname}#p-${id}`;
      const product = byId(id);
      if (navigator.share) {
        try {
          await navigator.share({ title: product?.dataset.name || "Voltcart", url });
        } catch {
          /* user dismissed the sheet */
        }
      } else {
        toast("Sharing isn't on this browser. Copy the link instead.");
      }
    });
    row.append(compare, copy, share);
  }
  return row;
}

function openProduct(id, mode) {
  remember(id);
  const product = byId(id);
  const node = document.createElement("div");
  node.append(productNode(id), detailActions(id, mode));
  if (mode === "detail") {
    const note = document.createElement("p");
    note.className = "fine";
    note.textContent = "Example listing. Nothing here can be bought or shipped.";
    node.append(note);
  }
  openSheet(mode === "quick" ? "Quick view" : product?.dataset.name || "Product", node);
  track(mode === "quick" ? "quick_view" : "product_detail", { id });
  history.replaceState(null, "", `#p-${id}`);
}

function addCompare(id) {
  const ids = readJSON(keys.compare, []).filter((item) => item !== id);
  ids.unshift(id);
  writeJSON(keys.compare, ids.slice(0, 2));
  paintCompare();
  toast("Added to compare. Two at a time.");
}

function paintCompare() {
  const bar = document.querySelector("#compare-bar");
  if (!bar) return;
  const ids = readJSON(keys.compare, []);
  bar.hidden = ids.length === 0;
  const list = bar.querySelector("#compare-list");
  list.replaceChildren();
  ids.forEach((id) => {
    const product = byId(id);
    if (!product) return;
    const item = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = product.dataset.name || "";
    const meta = document.createElement("p");
    meta.className = "meta-line";
    meta.textContent = `${money(product.dataset.price)} · trend ${product.dataset.trend} · ${marginOf(product)}% · ${product.dataset.lead}d`;
    item.append(title, meta);
    list.append(item);
  });
}

function lineTotal(rows) {
  return rows.reduce((sum, row) => {
    const product = byId(row.id);
    return sum + (product ? Number(product.dataset.price) * row.qty : 0);
  }, 0);
}

function regionFee(region) {
  const table = {
    us: { label: "United States", fee: 6, days: "5–8" },
    eu: { label: "Europe", fee: 9, days: "7–12" },
    uk: { label: "United Kingdom", fee: 8, days: "6–10" },
    other: { label: "Other example lane", fee: 14, days: "12–20" },
  };
  return table[region] || table.us;
}

function renderCart() {
  const node = document.createElement("div");
  const rows = cart();
  if (!rows.length) {
    const empty = document.createElement("p");
    empty.textContent = "The example bag is empty. Nothing is reserved and nothing is charged.";
    node.append(empty);
    return node;
  }
  rows.forEach((row) => {
    const product = byId(row.id);
    if (!product) return;
    const line = document.createElement("div");
    line.className = "cart-line";
    const name = document.createElement("p");
    name.textContent = `${product.dataset.name} · ${money(product.dataset.price)}`;
    const controls = document.createElement("div");
    controls.className = "qty";
    const minus = document.createElement("button");
    minus.type = "button";
    minus.textContent = "−";
    minus.setAttribute("aria-label", `Fewer ${product.dataset.name}`);
    const count = document.createElement("span");
    count.textContent = String(row.qty);
    const plus = document.createElement("button");
    plus.type = "button";
    plus.textContent = "+";
    plus.setAttribute("aria-label", `More ${product.dataset.name}`);
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "Remove";
    minus.addEventListener("click", () => {
      setQty(row.id, row.qty - 1);
      openSheet("Example bag", renderCart());
    });
    plus.addEventListener("click", () => {
      setQty(row.id, Math.min(9, row.qty + 1));
      openSheet("Example bag", renderCart());
    });
    remove.addEventListener("click", () => {
      setQty(row.id, 0);
      openSheet("Example bag", renderCart());
    });
    controls.append(minus, count, plus, remove);
    line.append(name, controls);
    node.append(line);
  });

  const promoOn = localStorage.getItem(keys.promo) === "EXAMPLE10";
  const sub = lineTotal(rows);
  const discount = promoOn ? Math.round(sub * 0.1) : 0;
  const region = document.querySelector("#ship-region")?.value || "us";
  const ship = regionFee(region);
  const summary = document.createElement("p");
  summary.className = "sheet-name";
  summary.textContent = `Example subtotal ${money(sub - discount)}${promoOn ? " after EXAMPLE10" : ""} + ${money(ship.fee)} example lane (${ship.days} days). No payment.`;
  const promo = document.createElement("form");
  promo.className = "stack-form";
  const promoLabel = document.createElement("label");
  promoLabel.textContent = "Demo code";
  const promoInput = document.createElement("input");
  promoInput.value = promoOn ? "EXAMPLE10" : "";
  promoInput.maxLength = 20;
  promoInput.setAttribute("aria-label", "Demo code");
  const promoBtn = document.createElement("button");
  promoBtn.type = "submit";
  promoBtn.className = "btn btn-ghost";
  promoBtn.textContent = "Apply";
  promo.append(promoLabel, promoInput, promoBtn);
  promo.addEventListener("submit", (event) => {
    event.preventDefault();
    const code = promoInput.value.trim().toUpperCase();
    if (code === "EXAMPLE10") {
      localStorage.setItem(keys.promo, code);
      toast("EXAMPLE10 is an example 10% off. Nothing is billed.");
    } else {
      localStorage.removeItem(keys.promo);
      toast("That code isn't in this demo. Try EXAMPLE10.");
    }
    openSheet("Example bag", renderCart());
  });

  const noteLabel = document.createElement("label");
  noteLabel.textContent = "Note for this example order";
  const note = document.createElement("textarea");
  note.maxLength = 180;
  note.value = localStorage.getItem(keys.note) || "";
  note.addEventListener("change", () => localStorage.setItem(keys.note, note.value));
  const actions = document.createElement("div");
  actions.className = "sheet-actions";
  const checkout = document.createElement("button");
  checkout.type = "button";
  checkout.className = "btn";
  checkout.textContent = "Preview example order";
  checkout.addEventListener("click", () => placeExampleOrder());
  const clear = document.createElement("button");
  clear.type = "button";
  clear.className = "btn btn-ghost";
  clear.textContent = "Clear bag";
  clear.addEventListener("click", () => {
    saveCart([]);
    openSheet("Example bag", renderCart());
  });
  actions.append(checkout, clear);
  node.append(summary, promo, noteLabel, note, actions);
  const fine = document.createElement("p");
  fine.className = "fine";
  fine.textContent = "Example checkout. Your card is never asked for.";
  node.append(fine);
  return node;
}

function placeExampleOrder() {
  const rows = cart();
  if (!rows.length) return;
  const sub = lineTotal(rows);
  const promoOn = localStorage.getItem(keys.promo) === "EXAMPLE10";
  const order = {
    id: `ex-${Date.now()}`,
    lines: rows.map((row) => ({ id: row.id, qty: row.qty, name: byId(row.id)?.dataset.name || row.id })),
    subtotal: promoOn ? Math.round(sub * 0.9) : sub,
    note: localStorage.getItem(keys.note) || "",
    at: new Date().toISOString(),
  };
  const orders = readJSON(keys.orders, []);
  orders.unshift(order);
  writeJSON(keys.orders, orders.slice(0, 5));
  saveCart([]);
  track("example_order", { id: order.id });
  const node = document.createElement("div");
  const title = document.createElement("p");
  title.className = "sheet-name";
  title.textContent = `Example order ${order.id}`;
  const body = document.createElement("p");
  body.textContent = order.lines.map((line) => `${line.qty} × ${line.name}`).join(", ");
  const total = document.createElement("p");
  total.textContent = `Example total ${money(order.subtotal)}. No payment was taken. This receipt stays in this browser.`;
  if (order.note) {
    const note = document.createElement("p");
    note.textContent = order.note;
    node.append(title, body, note, total);
  } else node.append(title, body, total);
  const print = document.createElement("button");
  print.type = "button";
  print.className = "btn btn-ghost";
  print.textContent = "Print this preview";
  print.addEventListener("click", () => window.print());
  node.append(print);
  openSheet("Example receipt", node);
  announce("Example order saved in this browser. No payment was taken.");
}

function renderWish() {
  const node = document.createElement("div");
  const ids = wish();
  if (!ids.length) {
    const empty = document.createElement("p");
    empty.textContent = "Nothing saved yet. The list stays on this device.";
    node.append(empty);
    return node;
  }
  ids.forEach((id) => {
    const product = byId(id);
    if (!product) return;
    const line = document.createElement("div");
    line.className = "cart-line";
    const name = document.createElement("p");
    name.textContent = `${product.dataset.name} · ${money(product.dataset.price)}`;
    const actions = document.createElement("div");
    actions.className = "sheet-actions";
    const bag = document.createElement("button");
    bag.type = "button";
    bag.className = "btn";
    bag.textContent = "Bag";
    bag.addEventListener("click", () => addToCart(id));
    const drop = document.createElement("button");
    drop.type = "button";
    drop.className = "btn btn-ghost";
    drop.textContent = "Remove";
    drop.addEventListener("click", () => {
      toggleWish(id);
      openSheet("Wishlist", renderWish());
    });
    actions.append(bag, drop);
    line.append(name, actions);
    node.append(line);
  });
  return node;
}

function paintRecent() {
  const mount = document.querySelector("#recent");
  if (!mount) return;
  const ids = readJSON(keys.recent, []);
  mount.hidden = ids.length === 0;
  const list = mount.querySelector("#recent-list");
  list.replaceChildren();
  ids.forEach((id) => {
    const product = byId(id);
    if (!product) return;
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = product.dataset.name || id;
    button.addEventListener("click", () => openProduct(id, "detail"));
    list.append(button);
  });
}

function applyFilters() {
  const query = (document.querySelector("#product-search")?.value || "").trim().toLowerCase();
  const cat = document.querySelector("[data-cat-chip][aria-pressed='true']")?.dataset.catChip || "All";
  const sort = document.querySelector("#product-sort")?.value || "featured";
  const floor = Number(document.querySelector("#margin-floor")?.value || 0);
  const list = products();
  let shown = 0;
  list.forEach((product) => {
    const name = (product.dataset.name || "").toLowerCase();
    const blob = `${name} ${product.dataset.cat || ""} ${product.dataset.blurb || ""}`.toLowerCase();
    const catOk = cat === "All" || product.dataset.cat === cat;
    const textOk = !query || blob.includes(query);
    const marginOk = marginOf(product) >= floor;
    const visible = catOk && textOk && marginOk;
    product.hidden = !visible;
    if (visible) shown += 1;
    product.classList.toggle("feature", sort === "featured" && product.dataset.id === "drift" && visible);
  });
  const ranked = [...list];
  ranked.sort((a, b) => {
    if (sort === "trend") return Number(b.dataset.trend) - Number(a.dataset.trend);
    if (sort === "price-asc") return Number(a.dataset.price) - Number(b.dataset.price);
    if (sort === "price-desc") return Number(b.dataset.price) - Number(a.dataset.price);
    if (sort === "margin") return marginOf(b) - marginOf(a);
    return Number(a.dataset.order) - Number(b.dataset.order);
  });
  const grid = document.querySelector(".floor-grid");
  ranked.forEach((product) => grid.append(product));
  const count = document.querySelector("#result-count");
  if (count) count.textContent = `Showing ${shown} of ${list.length} example products.`;
  document.querySelectorAll("[data-cat-chip]").forEach((chip) => {
    if (chip.dataset.catChip === "All") return;
    const total = list.filter((product) => product.dataset.cat === chip.dataset.catChip).length;
    chip.textContent = `${chip.dataset.catChip} ${total}`;
  });
}

function paintPrices() {
  products().forEach((product) => {
    const price = product.querySelector(".price");
    if (price) price.textContent = money(product.dataset.price);
    const meta = product.querySelector(".meta-line");
    if (meta) meta.textContent = `${product.dataset.lead} days · ${marginOf(product)}% example margin`;
  });
  const cartDialog = sheet();
  if (cartDialog?.open && document.querySelector("#sheet-title")?.textContent === "Example bag") {
    openSheet("Example bag", renderCart());
  }
}

function enhanceProducts() {
  products().forEach((product, index) => {
    product.dataset.order = String(index);
    const heading = product.querySelector("h3");
    product.dataset.name = heading?.textContent?.trim() || product.dataset.id;
    if (!product.dataset.blurb) {
      const blurb = product.querySelector(".blurb");
      product.dataset.blurb = blurb?.textContent?.trim() || "Example product. Placeholder price. Not for sale.";
    }
    const art = product.querySelector(".product-art");
    if (art && !art.querySelector(".trend-badge")) {
      const badge = document.createElement("span");
      badge.className = "trend-badge";
      const trend = Number(product.dataset.trend);
      badge.textContent = trend >= 70 ? `Hot +${trend}` : trend < 40 ? `Cool +${trend}` : `+${trend}`;
      art.append(badge);
    }
    const titleBtn = document.createElement("button");
    titleBtn.type = "button";
    titleBtn.className = "name-btn";
    titleBtn.textContent = product.dataset.name;
    titleBtn.addEventListener("click", () => openProduct(product.dataset.id, "detail"));
    if (heading) heading.replaceChildren(titleBtn);
    const body = product.querySelector(".product-body");
    if (body && !body.querySelector(".meta-line")) {
      const meta = document.createElement("p");
      meta.className = "meta-line";
      body.append(meta);
    }
    if (body && !body.querySelector(".product-actions")) {
      const actions = document.createElement("div");
      actions.className = "product-actions";
      [["wish", "Wish"], ["bag", "Bag"], ["quick", "View"]].forEach(([act, label]) => {
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.act = act;
        button.textContent = label;
        button.addEventListener("click", () => {
          if (act === "wish") toggleWish(product.dataset.id);
          if (act === "bag") addToCart(product.dataset.id);
          if (act === "quick") openProduct(product.dataset.id, "quick");
        });
        actions.append(button);
      });
      body.append(actions);
    }
  });
  paintPrices();
  paintBadges();
}

function setupFloor() {
  const chips = document.querySelector("#cat-chips");
  if (!chips) return;
  const cats = ["All", ...new Set(products().map((product) => product.dataset.cat))];
  cats.forEach((cat) => {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.catChip = cat;
    button.textContent = cat;
    button.setAttribute("aria-pressed", String(cat === "All"));
    button.addEventListener("click", () => {
      chips.querySelectorAll("button").forEach((chip) => chip.setAttribute("aria-pressed", "false"));
      button.setAttribute("aria-pressed", "true");
      applyFilters();
      announce(document.querySelector("#result-count")?.textContent || "");
    });
    chips.append(button);
  });
  document.querySelector("#product-search")?.addEventListener("input", () => {
    applyFilters();
    track("search", { q: document.querySelector("#product-search").value.slice(0, 40) });
  });
  document.querySelector("#product-sort")?.addEventListener("change", () => {
    applyFilters();
    track("sort", { sort: document.querySelector("#product-sort").value });
  });
  document.querySelector("#currency-toggle")?.addEventListener("click", () => {
    const next = localStorage.getItem(keys.currency) === "EUR" ? "USD" : "EUR";
    localStorage.setItem(keys.currency, next);
    document.querySelector("#currency-toggle").textContent = next;
    document.querySelector("#currency-toggle").setAttribute("aria-label", `Prices showing example ${next}`);
    paintPrices();
  });
  const currency = localStorage.getItem(keys.currency) === "EUR" ? "EUR" : "USD";
  const currencyBtn = document.querySelector("#currency-toggle");
  if (currencyBtn) currencyBtn.textContent = currency;
  applyFilters();
}

function setupDesk() {
  document.querySelector("#margin-floor")?.addEventListener("input", () => {
    const label = document.querySelector("#margin-floor-label");
    const value = document.querySelector("#margin-floor").value;
    if (label) label.textContent = `${value}%`;
    applyFilters();
  });
  document.querySelector("#margin-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const price = Number(document.querySelector("#calc-price").value);
    const cost = Number(document.querySelector("#calc-cost").value);
    const out = document.querySelector("#calc-out");
    if (!price || cost < 0 || cost >= price) {
      out.textContent = "Use an example price above the landed cost.";
      return;
    }
    const margin = Math.round((1 - cost / price) * 100);
    const profit = price - cost;
    out.textContent = `Example margin ${margin}% · ${money(profit)} on a ${money(price)} example price. Not a quote.`;
    announce(out.textContent);
  });
  document.querySelector("#ship-region")?.addEventListener("change", () => {
    const ship = regionFee(document.querySelector("#ship-region").value);
    const out = document.querySelector("#ship-out");
    out.textContent = `${ship.label}: example ${money(ship.fee)}, ${ship.days} days. A sample lane, not a carrier rate.`;
    announce(out.textContent);
  });

  const quiz = document.querySelector("#quiz");
  quiz?.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(quiz);
    const place = String(data.get("place") || "");
    const budget = String(data.get("budget") || "");
    const weight = String(data.get("weight") || "trend");
    const ranked = products()
      .map((product) => {
        let score = weight === "margin" ? marginOf(product) : Number(product.dataset.trend);
        if (place && product.dataset.cat === place) score += 40;
        const price = Number(product.dataset.price);
        if (budget === "low" && price <= 30) score += 20;
        if (budget === "mid" && price > 30 && price <= 60) score += 20;
        if (budget === "high" && price > 60) score += 20;
        return { product, score };
      })
      .sort((a, b) => b.score - a.score);
    const top = ranked[0]?.product;
    const out = document.querySelector("#quiz-out");
    out.replaceChildren();
    if (!top) return;
    const line = document.createElement("p");
    line.textContent = `Scout match: ${top.dataset.name}. Example only — add it to the bag if you want to see the cart.`;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn";
    button.textContent = "Add match to bag";
    button.addEventListener("click", () => addToCart(top.dataset.id));
    out.append(line, button);
    track("quiz", { id: top.dataset.id });
  });
}

function setupStories() {
  const quotes = [...document.querySelectorAll(".quote")];
  if (quotes.length < 2) return;
  let index = 0;
  const show = (next) => {
    index = (next + quotes.length) % quotes.length;
    quotes.forEach((quote, i) => {
      quote.hidden = i !== index;
    });
  };
  show(0);
  document.querySelector("#quote-next")?.addEventListener("click", () => show(index + 1));
  document.querySelector("#quote-prev")?.addEventListener("click", () => show(index - 1));
  const frame = document.querySelector("#quotes");
  if (!reduced && frame) {
    let timer = window.setInterval(() => show(index + 1), 7000);
    frame.addEventListener("mouseenter", () => window.clearInterval(timer));
    frame.addEventListener("mouseleave", () => {
      timer = window.setInterval(() => show(index + 1), 7000);
    });
    frame.addEventListener("focusin", () => window.clearInterval(timer));
  }
}

function setupFaq() {
  const input = document.querySelector("#faq-search");
  input?.addEventListener("input", () => {
    const query = input.value.trim().toLowerCase();
    document.querySelectorAll(".faq-list details").forEach((item) => {
      const text = item.textContent.toLowerCase();
      item.hidden = Boolean(query) && !text.includes(query);
      if (query && text.includes(query)) item.open = true;
    });
  });
}

function setupChrome() {
  document.querySelector("#sheet-close")?.addEventListener("click", () => sheet()?.close());
  document.querySelector("#shortcuts-close")?.addEventListener("click", () => document.querySelector("#shortcuts")?.close());
  document.querySelector("#compare-clear")?.addEventListener("click", () => {
    writeJSON(keys.compare, []);
    paintCompare();
  });
  document.querySelector("#open-cart")?.addEventListener("click", () => openSheet("Example bag", renderCart()));
  document.querySelector("#dock-cart")?.addEventListener("click", () => openSheet("Example bag", renderCart()));
  document.querySelector("#open-wish")?.addEventListener("click", () => openSheet("Wishlist", renderWish()));
  document.querySelector("#dock-wish")?.addEventListener("click", () => openSheet("Wishlist", renderWish()));
  document.querySelector("#dock-search")?.addEventListener("click", () => {
    document.querySelector("#floor")?.scrollIntoView();
    document.querySelector("#product-search")?.focus();
  });
  document.querySelector("#back-top")?.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  });
  document.querySelector("#clear-demo")?.addEventListener("click", () => {
    const ok = window.confirm("Clear cart, wishlist, waitlist, and other demo data saved in this browser?");
    if (!ok) return;
    [keys.waitlist, keys.cart, keys.wish, keys.recent, keys.orders, keys.note, keys.promo, keys.compare].forEach((key) => {
      localStorage.removeItem(key);
    });
    paintBadges();
    paintRecent();
    paintCompare();
    toast("Demo data cleared on this device.");
  });
  document.querySelector("#shortcuts-open")?.addEventListener("click", () => {
    document.querySelector("#shortcuts")?.showModal();
  });

  const deal = document.querySelector("#deal");
  if (deal && localStorage.getItem(keys.deal) === "1") deal.hidden = true;
  document.querySelector("#deal-dismiss")?.addEventListener("click", () => {
    deal.hidden = true;
    localStorage.setItem(keys.deal, "1");
  });
  const clock = document.querySelector("#deal-clock");
  const tick = () => {
    if (!clock) return;
    const delta = DEAL_END - Date.now();
    if (delta <= 0) {
      clock.textContent = "Example window closed";
      return;
    }
    const days = Math.floor(delta / 86400000);
    const hours = Math.floor((delta % 86400000) / 3600000);
    const mins = Math.floor((delta % 3600000) / 60000);
    clock.textContent = `${days}d ${hours}h ${mins}m`;
  };
  tick();
  window.setInterval(tick, reduced ? 60000 : 1000);

  document.querySelector("#deal-code")?.addEventListener("click", () => {
    localStorage.setItem(keys.promo, "EXAMPLE10");
    toast("EXAMPLE10 is staged for the example bag.");
    openSheet("Example bag", renderCart());
  });

  const progress = document.querySelector("#progress-bar");
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (progress) progress.style.width = `${max > 0 ? (window.scrollY / max) * 100 : 0}%`;
    const top = document.querySelector("#back-top");
    if (top) top.hidden = window.scrollY < 700;
    const links = [...document.querySelectorAll(".nav-links a, #nav-panel a")];
    let current = "";
    document.querySelectorAll("main section[id]").forEach((section) => {
      if (section.getBoundingClientRect().top < 140) current = section.id;
    });
    links.forEach((link) => {
      const on = link.getAttribute("href") === `#${current}`;
      if (on) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
  };
  document.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  document.addEventListener("keydown", (event) => {
    const tag = event.target?.tagName;
    const typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || event.target?.isContentEditable;
    if (event.key === "/" && !typing) {
      event.preventDefault();
      document.querySelector("#product-search")?.focus();
    }
    if ((event.key === "?" || (event.shiftKey && event.key === "/")) && !typing) {
      event.preventDefault();
      document.querySelector("#shortcuts")?.showModal();
    }
  });

  const offline = document.querySelector("#offline");
  const paintNet = () => {
    if (offline) offline.hidden = navigator.onLine;
  };
  window.addEventListener("online", paintNet);
  window.addEventListener("offline", paintNet);
  paintNet();

  const hash = location.hash.replace("#p-", "");
  if (hash && byId(hash)) openProduct(hash, "detail");

  if (localStorage.getItem(keys.news) !== "1") {
    window.setTimeout(() => {
      const popup = document.querySelector("#news-popup");
      if (!popup || popup.open) return;
      if (document.querySelector("#sheet")?.open) return;
      popup.showModal();
    }, 16000);
  }
  document.querySelector("#news-dismiss")?.addEventListener("click", () => {
    localStorage.setItem(keys.news, "1");
    document.querySelector("#news-popup")?.close();
  });
  document.querySelector("#news-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const input = document.querySelector("#news-email");
    const email = input.value.trim().toLowerCase();
    const note = document.querySelector("#news-note");
    if (!emailPattern.test(email)) {
      note.textContent = "Use a full email address.";
      return;
    }
    const list = readWaitlist();
    if (!list.includes(email)) {
      list.push(email);
      try {
        writeJSON(keys.waitlist, list);
      } catch {
        note.textContent = "Couldn't save it in this browser.";
        return;
      }
    }
    localStorage.setItem(keys.news, "1");
    note.textContent = "Saved in this browser only.";
    track("newsletter", {});
    window.setTimeout(() => document.querySelector("#news-popup")?.close(), 700);
  });

  if (import.meta.env.PROD && "serviceWorker" in navigator) {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL }).catch(() => undefined);
  }
}

export function initUpgrades() {
  if (!document.querySelector(".floor-grid")) return;
  enhanceProducts();
  setupFloor();
  setupDesk();
  setupStories();
  setupFaq();
  setupChrome();
  paintRecent();
  paintCompare();
  paintBadges();
}

initUpgrades();
