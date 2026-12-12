import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const metadata = { title: "Wishlist" };

export default async function WishlistPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const items = await prisma.wishlistItem.findMany({ where: { userId: session.user.id }, include: { product: true } });
  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      <h1 className="font-display text-5xl">Wishlist</h1>
      <ul className="mt-6 space-y-3">
        {items.map((item) => <li key={item.id}><Link href={`/products/${item.product.slug}`}>{item.product.name}</Link></li>)}
        {items.length === 0 ? <li className="text-muted">Nothing saved yet.</li> : null}
      </ul>
    </main>
  );
}
