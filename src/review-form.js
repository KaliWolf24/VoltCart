import products from "./products.json";
import { CONTACT_EMAIL } from "./config.js";
import { reviewMailto } from "./review-mail.js";

const form = document.querySelector("#review-form");
const select = document.querySelector("#review-product");
const status = document.querySelector("#review-status");

products.forEach((product) => {
  const option = document.createElement("option");
  option.value = product.id;
  option.textContent = product.name;
  select.append(option);
});

const requested = new URLSearchParams(location.search).get("p");
if (requested && products.some((product) => product.id === requested)) {
  select.value = requested;
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const product = products.find((item) => item.id === select.value);
  const data = new FormData(form);
  const rating = String(data.get("rating") || "");
  const name = String(data.get("name") || "").trim();
  const text = String(data.get("text") || "").trim();
  const orderEmail = String(data.get("email") || "").trim();
  if (!product || !rating || !name || !text) {
    status.textContent = "Choose a product, a rating, your name, and a review.";
    return;
  }
  const href = reviewMailto(CONTACT_EMAIL, {
    productName: product.name,
    rating,
    name,
    text,
    orderEmail,
  });
  if (!href) {
    status.textContent = "This store does not list a public email yet, so the review cannot open an email app.";
    return;
  }
  location.href = href;
});
