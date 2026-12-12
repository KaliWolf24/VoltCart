export const metadata = { title: "Shipping", description: "Shipping and tracking for Voltcart orders." };

export default function ShippingPolicyPage() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-10">
      <h1 className="font-display text-5xl">Shipping</h1>
      <p className="mt-4">Orders of $150 or more ship free. Otherwise shipping is $8. Tracking appears on the order when the supplier or an admin adds it. CJ orders are placed with merchant logistics when a CJ API key is configured.</p>
    </main>
  );
}
