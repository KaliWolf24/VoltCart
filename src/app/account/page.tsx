import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatCents } from "@/lib/money";

export const dynamic = "force-dynamic";
export const metadata = { title: "Account" };

export default async function AccountPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const orders = await prisma.order.findMany({ where: { userId: session.user.id }, orderBy: { createdAt: "desc" }, include: { items: true } });
  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      <h1 className="font-display text-5xl">Account</h1>
      <p className="mt-2 text-muted">{session.user.email}</p>
      <div className="mt-4 flex gap-4 text-sm"><Link href="/account/addresses">Addresses</Link></div>
      <h2 className="mt-8 font-display text-3xl">Orders</h2>
      <ul className="mt-4 space-y-4">
        {orders.map((order) => (
          <li key={order.id} className="border border-line p-4">
            <Link href={`/account/orders/${order.id}`} className="font-display text-2xl">{order.number}</Link>
            <p className="text-sm text-muted">{order.status} · {formatCents(order.totalCents)}{order.trackingNumber ? ` · ${order.trackingNumber}` : ""}</p>
          </li>
        ))}
        {orders.length === 0 ? <p className="text-muted">No orders yet.</p> : null}
      </ul>
    </main>
  );
}
