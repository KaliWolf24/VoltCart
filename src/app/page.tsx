import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { ProductArt } from "@/components/product-art";
import { formatCents } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const products = await prisma.product.findMany({
    where: { active: true },
    include: { variants: true, category: true },
    orderBy: { trendScore: "desc" },
    take: 4,
  });
  return (
    <main>
      <section className="mx-auto grid max-w-6xl gap-10 px-5 py-16 md:grid-cols-2">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-lime">The voltage floor</p>
          <h1 className="mt-3 font-display text-5xl leading-[0.95] md:text-7xl">AI finds the <em className="text-lime">winning</em> products. Then it runs the store.</h1>
          <p className="mt-5 max-w-xl text-muted">Voltcart keeps catalog, suppliers, checkout, and orders in one floor. You approve what goes live.</p>
          <div className="mt-8 flex gap-3">
            <Link href="/products" className="bg-lime px-4 py-3 font-medium text-ink">Shop the floor</Link>
            <Link href="/quiz" className="border border-line px-4 py-3">Product finder</Link>
          </div>
        </div>
        <aside className="border border-line p-5">
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-lime">Highest scores</p>
          <ul className="mt-4 space-y-3">
            {products.map((product) => (
              <li key={product.id} className="flex justify-between gap-3 border-t border-line pt-3">
                <Link href={`/products/${product.slug}`}>{product.name}</Link>
                <span className="font-mono text-xs text-lime">{product.trendScore}</span>
              </li>
            ))}
          </ul>
        </aside>
      </section>
      <section className="mx-auto grid max-w-6xl gap-4 px-5 pb-16 sm:grid-cols-2 lg:grid-cols-4">
        {products.map((product) => (
          <Link key={product.id} href={`/products/${product.slug}`} className="border border-line">
            <ProductArt art={product.art} />
            <div className="p-3">
              <p className="font-mono text-[11px] uppercase text-muted">{product.category.name}</p>
              <h2 className="font-display text-2xl">{product.name}</h2>
              <p>{formatCents(product.variants[0]?.priceCents ?? 0)}</p>
            </div>
          </Link>
        ))}
      </section>
    </main>
  );
}
