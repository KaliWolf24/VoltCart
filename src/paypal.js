import { CURRENCY, PAYPAL_CLIENT_ID, isSandbox } from "./config.js";

let loading = null;
let active = null;

export function loadPayPal() {
  if (window.paypal?.Buttons) return Promise.resolve(window.paypal);
  if (loading) return loading;
  const id = encodeURIComponent(PAYPAL_CLIENT_ID || "sb");
  const query = [
    `client-id=${id}`,
    "enable-funding=venmo,card",
    "disable-funding=paylater",
    `currency=${encodeURIComponent(CURRENCY)}`,
    "intent=capture",
    "components=buttons",
  ];
  if (isSandbox()) query.push("buyer-country=US");
  loading = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://www.paypal.com/sdk/js?${query.join("&")}`;
    script.async = true;
    script.onload = () => {
      if (window.paypal?.Buttons) resolve(window.paypal);
      else reject(new Error("PayPal loaded without Buttons"));
    };
    script.onerror = () => reject(new Error("PayPal failed to load"));
    document.head.append(script);
  });
  return loading;
}

/**
 * Render Smart Buttons into a visible element (not a native dialog).
 * createOrder and capture both run in the browser.
 */
export async function mountPayPal(container, createOrder, onPaid, onNotice) {
  if (!container) return;
  if (active) {
    try {
      await active.close();
    } catch {
      /* already closed */
    }
    active = null;
  }
  container.replaceChildren();
  const pending = document.createElement("p");
  pending.className = "fine";
  pending.textContent = "Loading PayPal, Venmo, and card…";
  container.append(pending);
  try {
    const paypal = await loadPayPal();
    container.replaceChildren();
    const buttons = paypal.Buttons({
      style: { layout: "vertical", shape: "rect", color: "gold", label: "paypal" },
      createOrder: (_data, actions) => {
        const order = createOrder();
        if (!order?.purchase_units?.[0]?.items?.length) {
          throw new Error("The bag is empty.");
        }
        return actions.order.create(order);
      },
      onApprove: async (_data, actions) => {
        const details = await actions.order.capture();
        const issue = details?.details?.[0]?.issue;
        if (issue === "INSTRUMENT_DECLINED") return actions.restart();
        if (details?.status && details.status !== "COMPLETED") {
          onNotice?.("PayPal did not mark this payment completed. Check the PayPal account before shipping.");
        }
        onPaid(details);
      },
      onCancel: () => onNotice?.("Checkout canceled. The bag is unchanged."),
      onError: () => onNotice?.("PayPal couldn't finish that payment. The bag is unchanged."),
    });
    if (typeof buttons.isEligible === "function" && !buttons.isEligible()) {
      container.textContent = "PayPal checkout isn't available in this browser.";
      return;
    }
    active = buttons;
    await buttons.render(container);
  } catch {
    container.replaceChildren();
    const failed = document.createElement("p");
    failed.className = "fine";
    failed.textContent = "PayPal didn't load. Check the connection, then try the bag again.";
    container.append(failed);
  }
}
