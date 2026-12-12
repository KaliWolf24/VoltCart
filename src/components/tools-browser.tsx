"use client";

import { useEffect, useState } from "react";
import { mountAddon } from "@/addons/run.js";
import { loaders } from "@/generated/loaders.js";

type Row = { n: number; group: string; title: string; batch: string };

export function ToolsBrowser() {
  const [rows, setRows] = useState<Row[]>([]);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [title, setTitle] = useState("");
  useEffect(() => {
    import("@/generated/catalog.js").then((mod) => setRows(mod.catalog as Row[]));
  }, []);
  const filtered = rows.filter((row) => `${row.n} ${row.title} ${row.group}`.toLowerCase().includes(query.toLowerCase()));
  const slice = filtered.slice(page * 24, page * 24 + 24);
  async function open(row: Row) {
    const load = (loaders as Record<string, () => Promise<{ addons: { n: number; title: string }[] }>>)[row.batch];
    const batch = await load();
    const addon = batch.addons.find((item) => item.n === row.n);
    const host = document.querySelector("#tool-host");
    if (!host || !addon) return;
    setTitle(`${addon.n}. ${addon.title}`);
    mountAddon(addon, host as HTMLElement);
  }
  return (
    <div className="mt-6">
      <input value={query} onChange={(event) => { setQuery(event.target.value); setPage(0); }} placeholder="Search tools" className="w-full border border-line bg-transparent p-3" />
      <p className="mt-3 font-mono text-xs uppercase text-muted">{filtered.length} add-ons</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {slice.map((row) => (
          <button key={row.n} type="button" onClick={() => open(row)} className="border border-line p-3 text-left">
            <span className="font-mono text-[11px] uppercase text-muted">{row.n} · {row.group}</span>
            <strong className="mt-1 block">{row.title}</strong>
          </button>
        ))}
      </div>
      <div className="mt-4 flex gap-2">
        <button type="button" className="border border-line px-3 py-2" onClick={() => setPage((value) => Math.max(0, value - 1))}>Previous</button>
        <button type="button" className="border border-line px-3 py-2" onClick={() => setPage((value) => value + 1)}>Next</button>
      </div>
      <section className="mt-8 border border-line p-4">
        <h2 className="font-display text-3xl">{title || "Pick a tool"}</h2>
        <div id="tool-host" className="mt-4 space-y-3" />
      </section>
    </div>
  );
}
