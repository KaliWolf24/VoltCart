export async function complete(system: string, user: string) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  });
  if (!res.ok) throw new Error(`LLM request failed (${res.status})`);
  const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  return json.choices?.[0]?.message?.content?.trim() ?? "";
}

export function heuristicTrendScore(input: { priceCents: number; costCents: number; inventory: number }) {
  const margin = input.priceCents > 0 ? (input.priceCents - input.costCents) / input.priceCents : 0;
  const stock = Math.min(input.inventory, 200) / 2;
  return Math.max(0, Math.min(100, Math.round(margin * 70 + stock * 0.3)));
}
