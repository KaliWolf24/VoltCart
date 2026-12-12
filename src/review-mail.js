export function reviewMessage({ productName, rating, name, text, orderEmail }) {
  const subject = `Voltcart review: ${productName}`;
  const lines = [
    `Product: ${productName}`,
    `Rating: ${rating} of 5`,
    `Name: ${name}`,
    `Review: ${text}`,
  ];
  if (orderEmail && String(orderEmail).trim()) lines.push(`Order email: ${String(orderEmail).trim()}`);
  return { subject, body: lines.join("\n") };
}

export function reviewMailto(address, fields) {
  const to = String(address || "").trim();
  if (!to) return "";
  const { subject, body } = reviewMessage(fields);
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
