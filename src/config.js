/**
 * Public store settings. The PayPal client id is safe to publish.
 * It cannot spend money by itself. The secret stays in your PayPal account.
 *
 * "sb" is PayPal's sandbox test id. A live Client ID (including a BAA id
 * from paypal.com/buttons) takes real payments. Steps are in the README.
 */
export const PAYPAL_CLIENT_ID = "BAA6f2so2iUmCnAqoGF7ks3hkPbVlcDNEIby3KnxdKR-tcB7ojJmjorQGygpACvvLcpAXcITh9g4hb4Fts";

/** Checkout currency. Prices in products.json are in this currency. */
export const CURRENCY = "USD";

export const STORE_NAME = "Voltcart";

/**
 * Optional public contact address. Shown on contact.html when set.
 * Example: export const CONTACT_EMAIL = "orders@yourdomain.com";
 */
export const CONTACT_EMAIL = "ktbug2024@gmail.com";

export function isSandbox() {
  return !PAYPAL_CLIENT_ID || PAYPAL_CLIENT_ID === "sb";
}
