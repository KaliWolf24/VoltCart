import Link from "next/link";
import { cartWithItems } from "@/lib/cart";
import { updateCartItem } from "@/lib/actions";
import { formatCents } from "@/lib/money";

export const dynamic = "force-dynamic";
export const metadata = { title: "Bag" };

export default async function CartPage() {
  const cart = await cartWithItems();
  const items = cart?.items ?? [];
  const subtotal = items.reduce((sum, item) => sum + item.variant.priceCents * item.quantity, 0);
  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      <h1 className="font-display text-5xl">Bag</h1>
      {items.length === 0 ? <p className="mt-6 text-muted">Your bag is empty.</p> : (
        <ul className="mt-6 divide-y divide-line">
          {items.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-4 py-4">
              <div>
                <p className="font-display text-2xl">{item.variant.product.name}</p>
                <p className="text-sm text-muted">{item.variant.name} · {formatCents(item.variant.priceCents)}</p>
              </div>
              <form action={updateCartItem} className="flex items-center gap-2">
                <input type="hidden" name="id" value={item.id} />
                <input name="quantity" type="number" min={0} defaultValue={item.quantity} className="w-16 border border-line bg-transparent p-2" />
                <button className="border border-line px-3 py-2" type="submit">Update</button>
              </form>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-6 text-xl">Subtotal {formatCents(subtotal)}</p>
      <Link href="/checkout" className="mt-4 inline-block bg-lime px-4 py-3 text-ink">Checkout</Link>
    </main>
  );
}
