import { prisma } from "@/lib/prisma";
import { formatCents } from "@/lib/money";
import { importSupplierProducts, scoreCatalog, syncSupplierStock, syncTracking } from "@/lib/actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin" };

export default async function AdminHome() {
  const [paid, orders, customers] = await Promise.all([
    prisma.order.aggregate({ where: { status: { in: ["PAID", "FULFILLING", "SHIPPED", "DELIVERED"] } }, _sum: { totalCents: true }, _count: true }),
    prisma.order.findMany({ orderBy: { createdAt: "desc" }, take: 5 }),
    prisma.user.count({ where: { role: "CUSTOMER" } }),
  ]);
  return (
    <main>
      <h1 className="font-display text-5xl">Sales</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <article className="border border-line p-4"><p className="text-sm text-muted">Paid orders</p><p className="font-display text-4xl">{paid._count}</p></article>
        <article className="border border-line p-4"><p className="text-sm text-muted">Revenue</p><p className="font-display text-4xl">{formatCents(paid._sum.totalCents ?? 0)}</p></article>
        <article className="border border-line p-4"><p className="text-sm text-muted">Customers</p><p className="font-display text-4xl">{customers}</p></article>
      </div>
      <ul className="mt-6 space-y-2">{orders.map((order) => <li key={order.id}>{order.number} · {order.status} · {formatCents(order.totalCents)}</li>)}</ul>
      <div className="mt-8 flex flex-wrap gap-3">
        <form action={scoreCatalog}><button className="border border-line px-3 py-2" type="submit">Score catalog</button></form>
        <form action={syncSupplierStock}><button className="border border-line px-3 py-2" type="submit">Sync supplier stock</button></form>
        <form action={syncTracking}><button className="border border-line px-3 py-2" type="submit">Sync tracking</button></form>
      </div>
      <form action={importSupplierProducts} className="mt-4 flex gap-2">
        <input name="query" placeholder="CJ search" className="border border-line bg-transparent px-3" />
        <button className="bg-lime px-3 py-2 text-ink" type="submit">Import from CJ</button>
      </form>
    </main>
  );
}
