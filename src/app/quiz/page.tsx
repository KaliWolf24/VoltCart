"use client";

import { useState } from "react";

const products = [
  { name: "Drift Beam Mini", cat: "Light", price: 72, trend: 180, margin: 57 },
  { name: "Halo Charge Puck", cat: "Power", price: 34, trend: 96, margin: 65 },
  { name: "Nimbus Carry Bottle", cat: "Carry", price: 28, trend: 74, margin: 68 },
  { name: "Arc Sling 2L", cat: "Carry", price: 58, trend: 61, margin: 62 },
  { name: "Lumen Fold Keys", cat: "Desk", price: 96, trend: 55, margin: 57 },
  { name: "Pulse Loop Set", cat: "Train", price: 22, trend: 49, margin: 73 },
];

export default function QuizPage() {
  const [match, setMatch] = useState("");
  return (
    <main className="mx-auto max-w-xl px-5 py-10">
      <h1 className="font-display text-5xl">Product finder</h1>
      <form className="mt-6 grid gap-3" onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const place = String(data.get("place"));
        const weight = String(data.get("weight"));
        const ranked = [...products].sort((a, b) => (weight === "margin" ? b.margin - a.margin : b.trend - a.trend) + (b.cat === place ? 20 : 0) - (a.cat === place ? 20 : 0));
        setMatch(ranked[0]?.name ?? "");
      }}>
        <select name="place" className="border border-line bg-ink p-3">
          {["Light", "Power", "Carry", "Desk", "Train"].map((cat) => <option key={cat}>{cat}</option>)}
        </select>
        <select name="weight" className="border border-line bg-ink p-3">
          <option value="trend">Weight trend</option>
          <option value="margin">Weight margin</option>
        </select>
        <button className="bg-lime px-4 py-3 text-ink" type="submit">Find a product</button>
      </form>
      {match ? <p className="mt-4 font-display text-3xl">{match}</p> : null}
    </main>
  );
}
