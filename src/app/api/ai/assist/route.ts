import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { complete } from "@/lib/ai";

export async function POST(request: Request) {
  const body = (await request.json()) as { message?: string };
  const message = (body.message ?? "").trim();
  if (!message) return NextResponse.json({ error: "Ask a question" }, { status: 400 });
  const products = await prisma.product.findMany({
    where: { active: true, OR: [{ name: { contains: message.split(" ")[0] ?? "", mode: "insensitive" } }, { description: { contains: message.split(" ")[0] ?? "", mode: "insensitive" } }] },
    include: { variants: true, category: true },
    take: 4,
  });
  const catalog = products.map((product) => `${product.name} (${product.category.name}, $${((product.variants[0]?.priceCents ?? 0) / 100).toFixed(2)}, score ${product.trendScore})`).join("; ");
  const ai = await complete("You are the Voltcart shopping assistant. Recommend only the listed products. Be brief.", `Customer: ${message}\nCatalog: ${catalog || "no keyword matches"}`);
  const fallback = products.length
    ? `From the floor: ${products.map((product) => product.name).join(", ")}.`
    : "I could not match that to a product on the floor. Try a category like light, carry, or desk.";
  return NextResponse.json({ reply: ai || fallback, products: products.map((product) => ({ slug: product.slug, name: product.name })) });
}
