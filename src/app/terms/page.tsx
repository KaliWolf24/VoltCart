export const metadata = { title: "Terms", description: "Terms for buying from Voltcart." };

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-10">
      <h1 className="font-display text-5xl">Terms</h1>
      <p className="mt-4">An order is a contract when Stripe marks the payment paid. Prices are in USD. Inventory is reserved when payment succeeds. Voltcart can cancel an order that cannot be sourced and refund it through Stripe.</p>
    </main>
  );
}
