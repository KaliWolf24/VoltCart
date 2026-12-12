import { keys, readJSON, writeJSON, track } from "./storage.js";
import { canBuy, findProduct, money as formatMoney, orderNote, paypalOrder, productPageUrl, relatedProducts, renderFloor, resolveLine, variantOf } from "./catalog.js";
import { reviewBlock } from "./reviews.js";
import { isSandbox } from "./config.js";
import { mountPayPal } from "./paypal.js";
import "./theme.js";

const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function money(usd) {
  return formatMoney(usd);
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
  if (!Array.isArray(parsed)) return [];
  return parsed.flatMap((row) => {
    const line = resolveLine(row);
    if (!line) return [];
    return [{ id: line.product.id, variantId: line.variant.id, qty: line.qty }];
  });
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
      const item = findProduct(id);
      const variant = variantOf(item);
      if (!canBuy(item, variant)) {
        bag.textContent = "Sold out";
        bag.disabled = true;
      } else {
        bag.disabled = false;
        bag.textContent = inBag ? "In the bag" : "Bag";
        bag.setAttribute("aria-pressed", String(inBag));
      }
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

function addToCart(id, qty = 1, variantId) {
  const product = findProduct(id);
  const variant = variantOf(product, variantId);
  if (!product || !canBuy(product, variant)) {
    toast(`${product?.name || "That item"} is sold out.`);
    return;
  }
  const rows = cart();
  const found = rows.find((row) => row.id === id && row.variantId === variant.id);
  if (found) found.qty = Math.min(9, found.qty + qty);
  else rows.push({ id, variantId: variant.id, qty: Math.min(9, qty) });
  saveCart(rows);
  toast(`${product.name} (${variant.name}) is in the bag.`);
  announce(`${product.name} added to the bag.`);
}

function setQty(id, variantId, qty) {
  let rows = cart();
  if (qty <= 0) rows = rows.filter((row) => !(row.id === id && row.variantId === variantId));
  else rows = rows.map((row) => (row.id === id && row.variantId === variantId ? { ...row, qty } : row));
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
    art.querySelector(".trend-badge")?.remove();
    wrap.append(art);
  }
  const copy = document.createElement("div");
  const name = document.createElement("p");
  name.className = "sheet-name";
  name.textContent = product.dataset.name || "";
  const facts = document.createElement("p");
  facts.className = "meta-line";
  const item = findProduct(id);
  facts.textContent = item
    ? `${money(item.price)} · ${money(item.shipping)} shipping · Ships in ${item.lead} days`
    : money(product.dataset.price);
  const blurb = document.createElement("p");
  blurb.textContent = product.dataset.blurb || "";
  copy.append(name, facts, blurb);
  wrap.append(copy);
  return wrap;
}

function detailActions(id, mode) {
  const row = document.createElement("div");
  row.className = "sheet-actions";
  const item = findProduct(id);
  const select = document.createElement("select");
  select.setAttribute("aria-label", `Option for ${item?.name || "product"}`);
  (item?.variants || []).forEach((variant) => {
    const option = document.createElement("option");
    option.value = variant.id;
    option.textContent = variant.inStock && item.inStock ? variant.name : `${variant.name} — sold out`;
    option.disabled = !variant.inStock || !item.inStock;
    select.append(option);
  });
  const bag = document.createElement("button");
  bag.type = "button";
  bag.className = "btn";
  bag.textContent = canBuy(item, variantOf(item)) ? "Add to bag" : "Sold out";
  bag.disabled = !canBuy(item, variantOf(item));
  bag.addEventListener("click", () => addToCart(id, 1, select.value));
  if (select.options.length) row.append(select);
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
    const pageUrl = productPageUrl(id);
    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(pageUrl);
        toast("Link copied.");
      } catch {
        toast(pageUrl);
      }
    });
    const shareRow = document.createElement("div");
    shareRow.className = "sheet-actions";
    [
      ["X", `https://twitter.com/intent/tweet?text=${encodeURIComponent(item?.name || "Voltcart")}&url=${encodeURIComponent(pageUrl)}`],
      ["Facebook", `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(pageUrl)}`],
      ["Snapchat", `https://www.snapchat.com/share?link=${encodeURIComponent(pageUrl)}`],
      ["Telegram", `https://t.me/share/url?url=${encodeURIComponent(pageUrl)}&text=${encodeURIComponent(item?.name || "Voltcart")}`],
    ].forEach(([label, href]) => {
      const link = document.createElement("a");
      link.className = "btn btn-ghost";
      link.href = href;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = label;
      shareRow.append(link);
    });
    row.append(compare, copy, shareRow);
  }
  return row;
}

function detailExtras(id) {
  const item = findProduct(id);
  const wrap = document.createElement("div");
  wrap.className = "detail-extra";
  if (item?.specs?.length) {
    const heading = document.createElement("h3");
    heading.textContent = "Specs";
    const list = document.createElement("ul");
    item.specs.forEach((spec) => {
      const li = document.createElement("li");
      li.textContent = spec;
      list.append(li);
    });
    wrap.append(heading, list);
  }
  if (item) {
    const ship = document.createElement("p");
    ship.textContent = `Ships in ${item.lead} days after payment. Shipping is ${money(item.shipping)} per unit. Unopened items can be returned within 30 days of delivery.`;
    const returns = document.createElement("p");
    const link = document.createElement("a");
    link.href = `${import.meta.env.BASE_URL}shipping.html`;
    link.textContent = "Shipping and returns";
    returns.append(link);
    wrap.append(ship, returns);
  }
  const reviews = reviewBlock(id);
  if (reviews) wrap.append(reviews);
  const reviewLink = document.createElement("p");
  const writeReview = document.createElement("a");
  writeReview.href = `${import.meta.env.BASE_URL}review.html?p=${encodeURIComponent(id)}`;
  writeReview.textContent = "Review this product";
  reviewLink.append(writeReview);
  wrap.append(reviewLink);
  const related = relatedProducts(id);
  if (related.length) {
    const heading = document.createElement("h3");
    heading.textContent = "You may also like";
    const row = document.createElement("div");
    row.className = "related-row";
    related.forEach((product) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = `${product.name} · ${money(product.price)}`;
      button.addEventListener("click", () => openProduct(product.id, "detail"));
      row.append(button);
    });
    wrap.append(heading, row);
  }
  return wrap;
}

function openProduct(id, mode) {
  remember(id);
  const product = byId(id);
  const node = document.createElement("div");
  node.append(productNode(id), detailActions(id, mode));
  if (mode === "detail") node.append(detailExtras(id));
  if (mode === "detail") {
    const note = document.createElement("p");
    note.className = "fine";
    note.textContent = "Choose an option, then pay with PayPal, Venmo, or a card. Shipping is charged per item from the catalog.";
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
    const row = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = product.dataset.name || "";
    const meta = document.createElement("p");
    meta.className = "meta-line";
    const catalogItem = findProduct(id);
    meta.textContent = catalogItem
      ? `${money(catalogItem.price)} · Ships in ${catalogItem.lead} days`
      : money(product.dataset.price);
    row.append(title, meta);
    list.append(row);
  });
}

function renderCart() {
  const node = document.createElement("div");
  const rows = cart();
  if (!rows.length) {
    const empty = document.createElement("p");
    empty.textContent = "The bag is empty.";
    node.append(empty);
    return node;
  }
  rows.forEach((row) => {
    const lineItem = resolveLine(row);
    if (!lineItem) return;
    const line = document.createElement("div");
    line.className = "cart-line";
    const name = document.createElement("p");
    name.textContent = `${lineItem.product.name} · ${lineItem.variant.name} · ${money(lineItem.product.price)}`;
    const controls = document.createElement("div");
    controls.className = "qty";
    const minus = document.createElement("button");
    minus.type = "button";
    minus.textContent = "−";
    minus.setAttribute("aria-label", `Fewer ${lineItem.product.name}`);
    const count = document.createElement("span");
    count.textContent = String(row.qty);
    const plus = document.createElement("button");
    plus.type = "button";
    plus.textContent = "+";
    plus.setAttribute("aria-label", `More ${lineItem.product.name}`);
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "Remove";
    minus.addEventListener("click", () => {
      setQty(row.id, row.variantId, row.qty - 1);
      openCheckout();
    });
    plus.addEventListener("click", () => {
      setQty(row.id, row.variantId, Math.min(9, row.qty + 1));
      openCheckout();
    });
    remove.addEventListener("click", () => {
      setQty(row.id, row.variantId, 0);
      openCheckout();
    });
    controls.append(minus, count, plus, remove);
    line.append(name, controls);
    node.append(line);
  });

  const priced = paypalOrder(rows);
  const summary = document.createElement("p");
  summary.className = "sheet-name";
  summary.textContent = `${money(priced.itemTotal / 100)} items + ${money(priced.shipping / 100)} shipping = ${money(priced.total / 100)}`;
  const noteLabel = document.createElement("label");
  noteLabel.textContent = "Gift note, optional";
  noteLabel.setAttribute("for", "gift-note");
  const note = document.createElement("textarea");
  note.id = "gift-note";
  note.maxLength = 120;
  note.value = localStorage.getItem(keys.note) || "";
  note.addEventListener("input", () => localStorage.setItem(keys.note, note.value.slice(0, 120)));
  const fine = document.createElement("p");
  fine.className = "fine";
  fine.textContent = "PayPal, Venmo, or a debit or credit card. The shipping address comes from the account you pay with. A gift note is sent with the PayPal order.";
  const phoneNodes = [];
  if (rows.some((row) => findProduct(row.id)?.needsPhone)) {
    const phoneLabel = document.createElement("label");
    phoneLabel.setAttribute("for", "order-phone");
    phoneLabel.textContent = "Phone number";
    const phone = document.createElement("input");
    phone.id = "order-phone";
    phone.type = "tel";
    phone.autocomplete = "tel";
    phone.maxLength = 20;
    phone.required = true;
    phone.value = localStorage.getItem(keys.phone) || "";
    phone.addEventListener("input", () => localStorage.setItem(keys.phone, phone.value.slice(0, 20)));
    const phoneFine = document.createElement("p");
    phoneFine.className = "fine";
    phoneFine.textContent = "This order needs a phone number. It is sent with the PayPal order.";
    phoneNodes.push(phoneLabel, phone, phoneFine);
  }
  const slot = document.createElement("div");
  slot.id = "paypal-buttons";
  const actions = document.createElement("div");
  actions.className = "sheet-actions";
  const clear = document.createElement("button");
  clear.type = "button";
  clear.className = "btn btn-ghost";
  clear.textContent = "Clear bag";
  clear.addEventListener("click", () => {
    saveCart([]);
    openCheckout();
  });
  actions.append(clear);
  node.append(summary, noteLabel, note, ...phoneNodes, fine, slot, actions);
  return node;
}

function openCheckout() {
  const panel = document.querySelector("#checkout");
  const body = document.querySelector("#checkout-body");
  const title = document.querySelector("#checkout-title");
  if (!panel || !body) return;
  if (title) title.textContent = "Bag";
  body.replaceChildren(renderCart());
  panel.hidden = false;
  document.body.classList.add("checkout-open");
  const slot = body.querySelector("#paypal-buttons");
  if (slot) {
    mountPayPal(slot, () => {
      const rows = cart();
      let note = "";
      try {
        note = orderNote(rows, localStorage.getItem(keys.note) || "");
      } catch (error) {
        toast(error.message);
        announce(error.message);
        throw error;
      }
      return paypalOrder(rows, note).order;
    }, onPaid, (message) => {
      toast(message);
      announce(message);
    });
  }
}

function closeCheckout() {
  const panel = document.querySelector("#checkout");
  if (panel) panel.hidden = true;
  document.body.classList.remove("checkout-open");
}

function shipLines(details) {
  const ship = details?.purchase_units?.[0]?.shipping;
  const address = ship?.address || {};
  return [
    ship?.name?.full_name,
    address.address_line_1,
    address.address_line_2,
    [address.admin_area_2, address.admin_area_1, address.postal_code].filter(Boolean).join(", "),
    address.country_code,
  ].filter(Boolean);
}

function onPaid(details) {
  const priced = paypalOrder(cart());
  const orderId = details?.id || "PayPal order";
  const orders = readJSON(keys.orders, []);
  orders.unshift({
    id: orderId,
    status: details?.status || "",
    at: new Date().toISOString(),
    total: priced.total / 100,
    lines: priced.lines.map((line) => ({
      name: line.product.name,
      variant: line.variant.name,
      qty: line.qty,
    })),
  });
  writeJSON(keys.orders, orders.slice(0, 8));
  saveCart([]);
  track("paypal_capture", { id: orderId, status: details?.status || "" });

  const node = document.createElement("div");
  const title = document.createElement("p");
  title.className = "sheet-name";
  title.textContent = "Paid";
  const idLine = document.createElement("p");
  idLine.textContent = `PayPal order ${orderId}`;
  const status = document.createElement("p");
  status.textContent = details?.status ? `Status ${details.status}` : "Captured";
  const body = document.createElement("p");
  body.textContent = priced.lines.map((line) => `${line.qty} × ${line.product.name} (${line.variant.name})`).join(", ");
  const total = document.createElement("p");
  total.textContent = `Total ${money(priced.total / 100)}. The order and shipping address are in your PayPal account.`;
  node.append(title, idLine, status, body, total);
  const address = shipLines(details);
  if (address.length) {
    const ship = document.createElement("p");
    ship.textContent = `Ship to ${address.join(", ")}`;
    node.append(ship);
  }
  const payer = [details?.payer?.name?.given_name, details?.payer?.name?.surname].filter(Boolean).join(" ");
  if (payer) {
    const who = document.createElement("p");
    who.textContent = `Paid by ${payer}`;
    node.append(who);
  }
  const print = document.createElement("button");
  print.type = "button";
  print.className = "btn btn-ghost";
  print.textContent = "Print confirmation";
  print.addEventListener("click", () => window.print());
  node.append(print);
  const titleNode = document.querySelector("#checkout-title");
  if (titleNode) titleNode.textContent = "Order confirmed";
  document.querySelector("#checkout-body")?.replaceChildren(node);
  announce(`Order ${orderId} paid.`);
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

function visibleNames() {
  return [...document.querySelectorAll(".floor-grid .product:not([hidden]) .name-btn")];
}

function focusProduct(step) {
  const names = visibleNames();
  if (!names.length) return;
  const index = names.indexOf(document.activeElement);
  const next = index === -1 ? 0 : Math.min(names.length - 1, Math.max(0, index + step));
  names[next]?.focus();
}

function readFloorQuery() {
  const params = new URLSearchParams(location.search);
  const search = document.querySelector("#product-search");
  if (search && params.has("q")) search.value = params.get("q");
  const sort = document.querySelector("#product-sort");
  if (sort && params.get("sort") && [...sort.options].some((option) => option.value === params.get("sort"))) {
    sort.value = params.get("sort");
  }
  const min = document.querySelector("#price-min");
  const max = document.querySelector("#price-max");
  if (min && params.has("min")) min.value = params.get("min");
  if (max && params.has("max")) max.value = params.get("max");
  const cat = params.get("cat");
  if (cat) document.querySelector(`[data-cat-chip="${CSS.escape(cat)}"]`)?.setAttribute("aria-pressed", "true");
  if (cat) {
    document.querySelectorAll("[data-cat-chip]").forEach((chip) => {
      chip.setAttribute("aria-pressed", String(chip.dataset.catChip === cat));
    });
  }
  const gift = params.get("gift");
  if (gift) {
    document.querySelectorAll("[data-gift-chip]").forEach((chip) => {
      chip.setAttribute("aria-pressed", String(chip.dataset.giftChip === gift));
    });
  }
}

function syncFloorQuery() {
  const params = new URLSearchParams(location.search);
  const search = document.querySelector("#product-search")?.value.trim() || "";
  const sort = document.querySelector("#product-sort")?.value || "featured";
  const min = document.querySelector("#price-min")?.value.trim() || "";
  const max = document.querySelector("#price-max")?.value.trim() || "";
  const cat = document.querySelector("[data-cat-chip][aria-pressed='true']")?.dataset.catChip || "All";
  const gift = document.querySelector("[data-gift-chip][aria-pressed='true']")?.dataset.giftChip || "All";
  const set = (key, value, skip) => {
    if (!value || value === skip) params.delete(key);
    else params.set(key, value);
  };
  set("q", search, "");
  set("sort", sort, "featured");
  set("min", min, "");
  set("max", max, "");
  set("cat", cat, "All");
  set("gift", gift, "All");
  const next = params.toString();
  const url = `${location.pathname}${next ? `?${next}` : ""}${location.hash}`;
  history.replaceState(null, "", url);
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
    const gift = document.querySelector("[data-gift-chip][aria-pressed='true']")?.dataset.giftChip || "All";
    const item = findProduct(product.dataset.id);
    const price = Number(item?.price);
    const minRaw = document.querySelector("#price-min")?.value?.trim() ?? "";
    const maxRaw = document.querySelector("#price-max")?.value?.trim() ?? "";
    const min = minRaw === "" ? null : Number(minRaw);
    const max = maxRaw === "" ? null : Number(maxRaw);
    const giftOk =
      gift === "All" ||
      (gift === "under-15" ? price < 15 : gift === "under-25" ? price < 25 : (item?.collections || []).includes(gift));
    const catOk = cat === "All" || product.dataset.cat === cat;
    const textOk = !query || blob.includes(query);
    const rangeOk = (min === null || Number.isNaN(min) || price >= min) && (max === null || Number.isNaN(max) || price <= max);
    const marginOk = marginOf(product) >= floor;
    const visible = catOk && textOk && marginOk && giftOk && rangeOk;
    product.hidden = !visible;
    if (visible) shown += 1;
    product.classList.toggle("feature", sort === "featured" && product.dataset.id === "drift-beam" && visible);
  });
  const ranked = [...list];
  ranked.sort((a, b) => {
    if (sort === "trend") return Number(b.dataset.trend) - Number(a.dataset.trend);
    if (sort === "price-asc") return Number(a.dataset.price) - Number(b.dataset.price);
    if (sort === "price-desc") return Number(b.dataset.price) - Number(a.dataset.price);
    if (sort === "name-asc") return (a.dataset.name || "").localeCompare(b.dataset.name || "");
    if (sort === "name-desc") return (b.dataset.name || "").localeCompare(a.dataset.name || "");
    if (sort === "margin") return marginOf(b) - marginOf(a);
    return Number(a.dataset.order) - Number(b.dataset.order);
  });
  const grid = document.querySelector(".floor-grid");
  ranked.forEach((product) => grid.append(product));
  const count = document.querySelector("#result-count");
  if (count) count.textContent = shown ? `Showing ${shown} of ${list.length} products.` : `No products match. Showing 0 of ${list.length}.`;
  syncFloorQuery();
  document.querySelectorAll("[data-cat-chip]").forEach((chip) => {
    if (chip.dataset.catChip === "All") return;
    const total = list.filter((product) => product.dataset.cat === chip.dataset.catChip).length;
    chip.textContent = `${chip.dataset.catChip} ${total}`;
  });
}

function paintPrices() {
  products().forEach((product) => {
    const item = findProduct(product.dataset.id);
    const price = product.querySelector(".price");
    if (price) price.textContent = money(item?.price ?? product.dataset.price);
    const meta = product.querySelector(".meta-line");
    if (meta && item) {
      const variant = variantOf(item);
      meta.textContent = `${variant?.name || item.category} · ${money(item.shipping)} shipping · Ships in ${item.lead} days`;
    }
  });
}

function enhanceProducts() {
  products().forEach((product, index) => {
    product.dataset.order = String(index);
    const heading = product.querySelector("h3");
    product.dataset.name = heading?.textContent?.trim() || product.dataset.id;
    if (!product.dataset.blurb) {
      const blurb = product.querySelector(".blurb");
      product.dataset.blurb = blurb?.textContent?.trim() || "";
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
  const gifts = document.querySelector("#gift-chips");
  if (gifts) {
    [
      ["All gifts", "All"],
      ["Under $15", "under-15"],
      ["Under $25", "under-25"],
      ["Stocking stuffers", "stocking"],
      ["For the desk", "desk"],
      ["For travel", "travel"],
    ].forEach(([label, id]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.giftChip = id;
      button.textContent = label;
      button.setAttribute("aria-pressed", String(id === "All"));
      button.addEventListener("click", () => {
        gifts.querySelectorAll("button").forEach((chip) => chip.setAttribute("aria-pressed", "false"));
        button.setAttribute("aria-pressed", "true");
        applyFilters();
        document.querySelector("#floor")?.scrollIntoView();
      });
      gifts.append(button);
    });
  }
  document.querySelectorAll("[data-gift-jump]").forEach((button) => {
    button.addEventListener("click", () => {
      const id = button.dataset.giftJump;
      const chip = document.querySelector(`[data-gift-chip="${id}"]`);
      chip?.click();
    });
  });
  const search = document.querySelector("#product-search");
  search?.addEventListener("input", () => {
    applyFilters();
    syncFloorQuery();
    track("search", { q: search.value.slice(0, 40) });
  });
  search?.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      search.value = "";
      applyFilters();
      syncFloorQuery();
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      focusProduct(1);
    }
  });
  document.querySelector("#product-sort")?.addEventListener("change", () => {
    applyFilters();
    syncFloorQuery();
    track("sort", { sort: document.querySelector("#product-sort").value });
  });
  document.querySelector("#price-min")?.addEventListener("input", () => {
    applyFilters();
    syncFloorQuery();
  });
  document.querySelector("#price-max")?.addEventListener("input", () => {
    applyFilters();
    syncFloorQuery();
  });
  readFloorQuery();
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
      out.textContent = "Use a selling price above the landed cost.";
      return;
    }
    const margin = Math.round((1 - cost / price) * 100);
    const profit = price - cost;
    out.textContent = `Margin ${margin}% · ${money(profit)} on a ${money(price)} price. This does not change what PayPal charges.`;
    announce(out.textContent);
  });

  const quiz = document.querySelector("#quiz");
  quiz?.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(quiz);
    const place = String(data.get("place") || "");
    const budget = String(data.get("budget") || "");
    const ranked = products()
      .map((product) => {
        let score = 0;
        if (place && product.dataset.cat === place) score += 40;
        const price = Number(product.dataset.price);
        if (budget === "low" && price <= 25) score += 20;
        if (budget === "mid" && price > 25 && price <= 45) score += 20;
        if (budget === "high" && price > 45) score += 20;
        return { product, score, order: Number(product.dataset.order) || 0 };
      })
      .sort((a, b) => b.score - a.score || a.order - b.order);
    const top = ranked[0]?.product;
    const out = document.querySelector("#quiz-out");
    out.replaceChildren();
    if (!top) return;
    const line = document.createElement("p");
    line.textContent = `${top.dataset.name}, ${money(top.dataset.price)}.`;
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
  document.querySelector("#open-cart")?.addEventListener("click", () => openCheckout());
  document.querySelector("#dock-cart")?.addEventListener("click", () => openCheckout());
  document.querySelector("#checkout-close")?.addEventListener("click", () => closeCheckout());
  document.querySelector("#checkout")?.addEventListener("click", (event) => {
    if (event.target?.id === "checkout") closeCheckout();
  });
  document.querySelector("#open-wish")?.addEventListener("click", () => openSheet("Wishlist", renderWish()));
  document.querySelector("#dock-wish")?.addEventListener("click", () => openSheet("Wishlist", renderWish()));
  document.querySelector("#dock-search")?.addEventListener("click", () => {
    document.querySelector("#floor")?.scrollIntoView();
    document.querySelector("#product-search")?.focus();
  });
  document.querySelector("#back-top")?.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  });
  document.querySelector("#clear-saved")?.addEventListener("click", () => {
    const ok = window.confirm("Clear the cart, wishlist, waitlist, and other notes saved in this browser?");
    if (!ok) return;
    [keys.waitlist, keys.cart, keys.wish, keys.recent, keys.orders, keys.note, keys.phone, keys.promo, keys.compare].forEach((key) => {
      localStorage.removeItem(key);
    });
    paintBadges();
    paintRecent();
    paintCompare();
    toast("Saved store data cleared on this device.");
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
  const progress = document.querySelector("#progress-bar");
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (progress) progress.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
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
    if (event.key === "Escape") closeCheckout();
    if (event.key === "/" && !typing) {
      event.preventDefault();
      document.querySelector("#product-search")?.focus();
    }
    if ((event.key === "ArrowDown" || event.key === "ArrowUp") && !typing) {
      const names = visibleNames();
      if (!names.length) return;
      const index = names.indexOf(document.activeElement);
      if (index === -1 && event.key === "ArrowDown") return;
      event.preventDefault();
      const next = event.key === "ArrowDown" ? Math.min(names.length - 1, index + 1) : Math.max(0, index - 1);
      names[next]?.focus();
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
  if (new URLSearchParams(location.search).get("open") === "bag") openCheckout();

  if (import.meta.env.PROD && "serviceWorker" in navigator) {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL }).catch(() => undefined);
  }
}

function showSandbox() {
  if (document.querySelector(".sandbox-note")) return;
  const note = document.createElement("p");
  note.className = "sandbox-note";
  note.textContent =
    "Sandbox checkout. PayPal is using the test client id sb, so a payment here is not a live charge. Put your Live Client ID in src/config.js before you take real orders.";
  document.body.prepend(note);
}

export function initUpgrades() {
  if (!document.querySelector(".floor-grid")) return;
  renderFloor();
  if (isSandbox()) showSandbox();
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
