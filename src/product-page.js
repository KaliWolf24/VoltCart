import { canBuy, findProduct, variantOf } from "./catalog.js";
import { keys, readJSON, writeJSON } from "./storage.js";
import { reviewBlock } from "./reviews.js";
import "./theme.js";

const reviewHost = document.querySelector("#reviews");
const reviews = reviewBlock(document.body.dataset.productId);
if (reviewHost && reviews) reviewHost.replaceChildren(reviews);

const id = document.body.dataset.productId;
const product = findProduct(id);
const button = document.querySelector("#add-bag");
const select = document.querySelector("#variant");

function cartRows() {
  const parsed = readJSON(keys.cart, []);
  return Array.isArray(parsed) ? parsed : [];
}

button?.addEventListener("click", () => {
  if (!product) return;
  const variant = variantOf(product, select?.value);
  if (!canBuy(product, variant)) return;
  const rows = cartRows().filter((row) => row && typeof row.id === "string");
  const found = rows.find((row) => row.id === product.id && row.variantId === variant.id);
  if (found) found.qty = Math.min(9, Number(found.qty || 1) + 1);
  else rows.push({ id: product.id, variantId: variant.id, qty: 1 });
  writeJSON(keys.cart, rows);
  location.href = `${import.meta.env.BASE_URL}?open=bag`;
});
