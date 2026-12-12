"use client";

import { useState } from "react";

export default function MarginPage() {
  const [result, setResult] = useState("");
  return (
    <main className="mx-auto max-w-xl px-5 py-10">
      <h1 className="font-display text-5xl">Margin</h1>
      <form className="mt-6 grid gap-3" onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const price = Number(data.get("price"));
        const cost = Number(data.get("cost"));
        if (!price || cost >= price) { setResult("Price has to sit above landed cost."); return; }
        const margin = Math.round((1 - cost / price) * 100);
        setResult(`${margin}% margin · $${(price - cost).toFixed(2)} contribution.`);
      }}>
        <input name="price" type="number" step="0.01" defaultValue={72} className="border border-line bg-transparent p-3" />
        <input name="cost" type="number" step="0.01" defaultValue={31} className="border border-line bg-transparent p-3" />
        <button className="bg-lime px-4 py-3 text-ink" type="submit">Calculate</button>
      </form>
      {result ? <p className="mt-4">{result}</p> : null}
    </main>
  );
}
