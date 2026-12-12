type MailOrder = {
  number: string;
  email: string;
  totalCents: number;
  items: { name: string; quantity: number }[];
};

export async function sendOrderEmail(order: MailOrder) {
  const key = process.env.AUTH_RESEND_KEY;
  const from = process.env.EMAIL_FROM ?? "Voltcart <orders@localhost>";
  const lines = order.items.map((item) => `${item.quantity} × ${item.name}`).join("\n");
  const text = `Order ${order.number} is paid.\n${lines}\nTotal $${(order.totalCents / 100).toFixed(2)}`;
  if (!key) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("AUTH_RESEND_KEY is required to send order email");
    }
    console.info(`Order email to ${order.email}: ${text}`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: order.email,
      subject: `Voltcart order ${order.number}`,
      text,
    }),
  });
  if (!res.ok) throw new Error(`Resend rejected the order email (${res.status})`);
}
