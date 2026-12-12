import { canBuy, findProduct, orderNote, paypalOrder, variantOf } from "./catalog.js";
import { keys, readJSON, writeJSON } from "./storage.js";
import { reviewBlock } from "./reviews.js";
import { mountPayPal } from "./paypal.js";
import "./theme.js";

const id = document.body.dataset.productId;
const product = findProduct(id);
const button = document.querySelector("#add-bag");
const sticky = document.querySelector("#sticky-add");
const select = document.querySelector("#variant");
const qtyInput = document.querySelector("#qty");
const totalNode = document.querySelector("#buy-total");
const stickyTotal = document.querySelector("#sticky-total");
const note = document.querySelector("#pay-note");

const reviewHost = document.querySelector("#reviews");
const reviews = reviewBlock(id);
if (reviewHost && reviews) reviewHost.replaceChildren(reviews);

function money(cents) {
  return `$${(cents / 100).toFixed(2)}`;
}

function selection() {
  const qty = Math.min(9, Math.max(1, Number(qtyInput?.value) || 1));
  if (qtyInput) qtyInput.value = String(qty);
  return { qty, variantId: select?.value };
}

function priced() {
  if (!product) return null;
  const { qty, variantId } = selection();
  return paypalOrder([{ id: product.id, variantId, qty }]);
}

function paintTotal() {
  const order = priced();
  if (!order || !totalNode) return;
  const text = `${money(order.itemTotal)} items + ${money(order.shipping)} shipping = ${money(order.total)}`;
  totalNode.textContent = text;
  if (stickyTotal) stickyTotal.textContent = text;
}

function cartRows() {
  const parsed = readJSON(keys.cart, []);
  return Array.isArray(parsed) ? parsed : [];
}

function addSelection() {
  if (!product) return;
  const { qty, variantId } = selection();
  const variant = variantOf(product, variantId);
  if (!canBuy(product, variant)) return;
  const rows = cartRows().filter((row) => row && typeof row.id === "string");
  const found = rows.find((row) => row.id === product.id && row.variantId === variant.id);
  if (found) found.qty = Math.min(9, Number(found.qty || 1) + qty);
  else rows.push({ id: product.id, variantId: variant.id, qty });
  writeJSON(keys.cart, rows);
  location.href = `${import.meta.env.BASE_URL}?open=bag`;
}

button?.addEventListener("click", addSelection);
sticky?.addEventListener("click", addSelection);
select?.addEventListener("change", paintTotal);
qtyInput?.addEventListener("input", paintTotal);
paintTotal();

const slot = document.querySelector("#paypal-slot");
if (slot && product?.needsPhone) {
  const label = document.createElement("label");
  label.setAttribute("for", "order-phone");
  label.textContent = "Phone number";
  const input = document.createElement("input");
  input.id = "order-phone";
  input.type = "tel";
  input.autocomplete = "tel";
  input.maxLength = 20;
  input.required = true;
  input.value = localStorage.getItem(keys.phone) || "";
  input.addEventListener("input", () => localStorage.setItem(keys.phone, input.value.slice(0, 20)));
  const hint = document.createElement("p");
  hint.className = "fine";
  hint.textContent = "This order needs a phone number. It is sent with the PayPal order.";
  slot.before(label, input, hint);
}
if (slot && product) {
  mountPayPal(
    slot,
    () => {
      const { qty, variantId } = selection();
      const rows = [{ id: product.id, variantId, qty }];
      let noteText = "";
      try {
        noteText = orderNote(rows, localStorage.getItem(keys.note) || "");
      } catch (error) {
        if (note) note.textContent = error.message;
        throw error;
      }
      return paypalOrder(rows, noteText).order;
    },
    (details) => {
      const orderId = details?.id ? ` PayPal order ${details.id}.` : "";
      if (note) note.textContent = `Payment received.${orderId} Check the PayPal account before shipping.`;
    },
    (message) => {
      if (note) note.textContent = message;
    },
  );
}

const zoom = document.querySelector("#zoom");
document.querySelector("#zoom-open")?.addEventListener("click", () => zoom?.showModal());
document.querySelector("#zoom-close")?.addEventListener("click", () => zoom?.close());

function go(which) {
  const target = document.body.dataset[which];
  if (target) location.href = `${import.meta.env.BASE_URL}p/${target}.html`;
}

let touchX = 0;
document.querySelector("#zoom-img")?.addEventListener("touchstart", (event) => {
  touchX = event.changedTouches[0]?.clientX || 0;
}, { passive: true });
document.querySelector("#zoom-img")?.addEventListener("touchend", (event) => {
  const end = event.changedTouches[0]?.clientX || 0;
  if (end - touchX > 48) go("prev");
  if (touchX - end > 48) go("next");
});
zoom?.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") go("prev");
  if (event.key === "ArrowRight") go("next");
});

document.querySelector("#copy-link")?.addEventListener("click", async () => {
  const href = location.href;
  try {
    await navigator.clipboard.writeText(href);
    if (note) note.textContent = "Link copied.";
  } catch {
    if (note) note.textContent = href;
  }
});
