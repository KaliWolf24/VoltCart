import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { ProductArt } from "@/components/product-art";
import { formatCents } from "@/lib/money";

export const dynamic = "force-dynamic";

export const metadata = { title: "Shop" };

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string; sort?: string }> }) {
  const params = await searchParams;
  const q = params.q?.trim() ?? "";
  const category = params.category ?? "";
  const sort = params.sort ?? "trend";
  const categories = await prisma.category.findMany({ orderBy: { name: "asc" } });
  const products = await prisma.product.findMany({
    where: {
      active: true,
      ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { description: { contains: q, mode: "insensitive" } }] } : {}),
      ...(category ? { category: { slug: category } } : {}),
    },
    include: { variants: true, category: true },
  });
  const ranked = [...products].sort((a, b) => {
    const ap = a.variants[0]?.priceCents ?? 0;
    const bp = b.variants[0]?.priceCents ?? 0;
    if (sort === "price-asc") return ap - bp;
    if (sort === "price-desc") return bp - ap;
    if (sort === "name") return a.name.localeCompare(b.name);
    return b.trendScore - a.trendScore;
  });
  return (
    <main className="mx-auto max-w-6xl px-5 py-10">
      <h1 className="font-display text-5xl">The floor</h1>
      <form className="mt-6 flex flex-wrap gap-3">
        <input name="q" defaultValue={q} placeholder="Search" className="min-h-12 flex-1 border border-line bg-transparent px-3" />
        <select name="category" defaultValue={category} className="min-h-12 border border-line bg-ink px-3">
          <option value="">All categories</option>
          {categories.map((item) => <option key={item.id} value={item.slug}>{item.name}</option>)}
        </select>
        <select name="sort" defaultValue={sort} className="min-h-12 border border-line bg-ink px-3">
          <option value="trend">Trend score</option>
          <option value="price-asc">Price, low</option>
          <option value="price-desc">Price, high</option>
          <option value="name">Name</option>
        </select>
        <button className="bg-lime px-4 text-ink" type="submit">Filter</button>
      </form>
      <p className="mt-4 font-mono text-xs uppercase text-muted">{ranked.length} products</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ranked.map((product) => (
          <Link key={product.id} href={`/products/${product.slug}`} className="border border-line">
            <ProductArt art={product.art} />
            <div className="p-3">
              <p className="font-mono text-[11px] uppercase text-muted">{product.category.name} · score {product.trendScore}</p>
              <h2 className="font-display text-2xl">{product.name}</h2>
              <p>{formatCents(Math.min(...product.variants.map((variant) => variant.priceCents)))}</p>
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}
