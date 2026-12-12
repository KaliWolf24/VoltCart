export const metadata = { title: "Privacy", description: "How Voltcart handles accounts, orders, and payments." };

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-10">
      <h1 className="font-display text-5xl">Privacy</h1>
      <p className="mt-4">Voltcart stores your account, addresses, and orders in the application database. Card numbers are collected by Stripe, not by this app. Magic-link and order emails are sent through Resend when that key is configured.</p>
      <p className="mt-3">The shopping assistant sends your question to the configured language model only when OPENAI_API_KEY is set. Supplier calls go to CJ Dropshipping only when CJ_API_KEY is set.</p>
    </main>
  );
}
