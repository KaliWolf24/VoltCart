import { CONTACT_EMAIL } from "./config.js";

const slot = document.querySelector("#contact-email");
if (slot && CONTACT_EMAIL) {
  const link = document.createElement("a");
  link.href = `mailto:${CONTACT_EMAIL}`;
  link.textContent = CONTACT_EMAIL;
  slot.append("Write the store at ", link, ".");
} else if (slot) {
  slot.textContent = "Until a public address is listed here, use the email on your PayPal receipt.";
}
