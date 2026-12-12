export function formatCents(cents: number, currency = "usd") {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(cents / 100);
}

export function shippingCentsFor(subtotalCents: number) {
  return subtotalCents >= 15000 ? 0 : 800;
}

export function quoteTotals(subtotalCents: number, percentOff = 0) {
  const discountCents = Math.round((subtotalCents * percentOff) / 100);
  const shippingCents = shippingCentsFor(subtotalCents);
  const totalCents = Math.max(0, subtotalCents - discountCents + shippingCents);
  return { subtotalCents, discountCents, shippingCents, totalCents };
}
