import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ProductArt } from "@/components/product-art";
import { formatCents } from "@/lib/money";
import { addToCart, toggleWishlist } from "@/lib/actions";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await prisma.product.findUnique({ where: { slug } });
  return {
    title: product?.seoTitle || product?.name || "Product",
    description: product?.seoDescription || product?.description.slice(0, 160),
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await prisma.product.findUnique({ where: { slug }, include: { variants: true, category: true } });
  if (!product || !product.active) notFound();
  return (
    <main className="mx-auto grid max-w-6xl gap-8 px-5 py-10 md:grid-cols-2">
      <ProductArt art={product.art} />
      <div>
        <p className="font-mono text-xs uppercase tracking-[0.14em] text-lime">{product.category.name} · score {product.trendScore}</p>
        <h1 className="mt-2 font-display text-5xl">{product.name}</h1>
        <p className="mt-4 text-muted">{product.description}</p>
        <form action={addToCart} className="mt-6 space-y-3">
          <label className="block text-sm">Variant
            <select name="variantId" className="mt-1 block w-full border border-line bg-ink p-3">
              {product.variants.map((variant) => (
                <option key={variant.id} value={variant.id}>
                  {variant.name} · {formatCents(variant.priceCents)} · {variant.inventory} in stock
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">Quantity
            <input name="quantity" type="number" min={1} max={9} defaultValue={1} className="mt-1 w-24 border border-line bg-transparent p-3" />
          </label>
          <button className="bg-lime px-4 py-3 font-medium text-ink" type="submit">Add to bag</button>
        </form>
        <form action={toggleWishlist.bind(null, product.id)} className="mt-3">
          <button className="border border-line px-4 py-3" type="submit">Save to wishlist</button>
        </form>
      </div>
    </main>
  );
}
