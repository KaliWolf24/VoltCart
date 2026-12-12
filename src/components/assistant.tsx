"use client";

import { useState } from "react";

export function Assistant() {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [reply, setReply] = useState("");
  async function ask(event: React.FormEvent) {
    event.preventDefault();
    const res = await fetch("/api/ai/assist", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message }) });
    const json = await res.json();
    setReply(json.reply || json.error);
  }
  return (
    <div className="fixed bottom-4 right-4 z-40 w-[min(100%-2rem,22rem)]">
      {open ? (
        <form onSubmit={ask} className="border border-line bg-ink p-3 shadow-lg">
          <p className="font-mono text-xs uppercase text-lime">Shopping assistant</p>
          <textarea value={message} onChange={(event) => setMessage(event.target.value)} className="mt-2 w-full border border-line bg-transparent p-2" rows={3} placeholder="What are you looking for?" />
          <button className="mt-2 bg-lime px-3 py-2 text-ink" type="submit">Ask</button>
          {reply ? <p className="mt-2 text-sm">{reply}</p> : null}
        </form>
      ) : null}
      <button className="mt-2 bg-lime px-3 py-2 text-ink" type="button" onClick={() => setOpen((value) => !value)}>{open ? "Close" : "Ask Voltcart"}</button>
    </div>
  );
}
