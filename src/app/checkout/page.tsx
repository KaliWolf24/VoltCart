"use client";

import { useState } from "react";

export default function CheckoutPage() {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  async function onSubmit(formData: FormData) {
    setPending(true);
    setError("");
    const res = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(formData.entries())),
    });
    const json = await res.json();
    setPending(false);
    if (!res.ok) {
      setError(json.error || "Checkout failed");
      return;
    }
    window.location.href = json.url;
  }
  return (
    <main className="mx-auto max-w-xl px-5 py-10">
      <h1 className="font-display text-5xl">Checkout</h1>
      <p className="mt-3 text-muted">Shipping and payment are handled by Stripe. Orders are recorded when Stripe confirms payment.</p>
      <form action={onSubmit} className="mt-6 grid gap-3">
        {[
          ["name", "Full name", true],
          ["email", "Email", true],
          ["line1", "Address", true],
          ["line2", "Apartment", false],
          ["city", "City", true],
          ["region", "State", true],
          ["postal", "Postal code", true],
          ["country", "Country", true],
          ["code", "Discount code", false],
        ].map(([name, label, required]) => (
          <label key={name} className="text-sm">{label}
            <input name={name} required={required === true} defaultValue={name === "country" ? "US" : ""} className="mt-1 w-full border border-line bg-transparent p-3" />
          </label>
        ))}
        {error ? <p className="text-red-300">{error}</p> : null}
        <button className="bg-lime px-4 py-3 font-medium text-ink" disabled={pending} type="submit">{pending ? "Redirecting…" : "Pay with Stripe"}</button>
      </form>
    </main>
  );
}
