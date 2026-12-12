import { prisma } from "@/lib/prisma";
import { saveProduct, writeDescription } from "@/lib/actions";
import { formatCents } from "@/lib/money";

export const dynamic = "force-dynamic";
export const metadata = { title: "Products" };

export default async function AdminProducts() {
  const [products, categories] = await Promise.all([
    prisma.product.findMany({ include: { variants: true, category: true }, orderBy: { name: "asc" } }),
    prisma.category.findMany(),
  ]);
  return (
    <main>
      <h1 className="font-display text-5xl">Products</h1>
      <ul className="mt-6 space-y-6">
        {products.map((product) => (
          <li key={product.id} className="border border-line p-4">
            <form action={saveProduct} className="grid gap-2 md:grid-cols-2">
              <input type="hidden" name="id" value={product.id} />
              <input name="name" defaultValue={product.name} className="border border-line bg-transparent p-2" />
              <input name="slug" defaultValue={product.slug} className="border border-line bg-transparent p-2" />
              <textarea name="description" defaultValue={product.description} className="border border-line bg-transparent p-2 md:col-span-2" />
              <input name="seoTitle" defaultValue={product.seoTitle ?? ""} placeholder="SEO title" className="border border-line bg-transparent p-2" />
              <input name="seoDescription" defaultValue={product.seoDescription ?? ""} placeholder="SEO description" className="border border-line bg-transparent p-2" />
              <select name="categoryId" defaultValue={product.categoryId} className="border border-line bg-ink p-2">
                {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
              </select>
              <input name="price" type="number" step="0.01" defaultValue={((product.variants[0]?.priceCents ?? 0) / 100).toFixed(2)} className="border border-line bg-transparent p-2" />
              <input name="inventory" type="number" defaultValue={product.variants[0]?.inventory ?? 0} className="border border-line bg-transparent p-2" />
              <label className="text-sm"><input name="active" type="checkbox" defaultChecked={product.active} /> Active</label>
              <button className="bg-lime px-3 py-2 text-ink" type="submit">Save</button>
            </form>
            <form action={writeDescription.bind(null, product.id)} className="mt-2">
              <button className="border border-line px-3 py-2" type="submit">Write description with AI</button>
            </form>
            <p className="mt-2 text-sm text-muted">{formatCents(product.variants[0]?.priceCents ?? 0)} · score {product.trendScore}</p>
          </li>
        ))}
      </ul>
      <h2 className="mt-10 font-display text-3xl">New product</h2>
      <form action={saveProduct} className="mt-4 grid gap-2">
        <input name="name" placeholder="Name" required className="border border-line bg-transparent p-2" />
        <input name="slug" placeholder="slug" required className="border border-line bg-transparent p-2" />
        <textarea name="description" placeholder="Description" required className="border border-line bg-transparent p-2" />
        <select name="categoryId" className="border border-line bg-ink p-2">{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select>
        <input name="price" type="number" step="0.01" placeholder="Price" required className="border border-line bg-transparent p-2" />
        <input name="inventory" type="number" placeholder="Inventory" required className="border border-line bg-transparent p-2" />
        <label><input name="active" type="checkbox" defaultChecked /> Active</label>
        <button className="bg-lime px-3 py-2 text-ink" type="submit">Create</button>
      </form>
    </main>
  );
}
