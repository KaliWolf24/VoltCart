import { prisma } from "@/lib/prisma";
import { updateOrder } from "@/lib/actions";
import { formatCents } from "@/lib/money";

export const dynamic = "force-dynamic";
export const metadata = { title: "Orders" };

const statuses = ["PENDING", "PAID", "FULFILLING", "SHIPPED", "DELIVERED", "CANCELLED"] as const;

export default async function OrdersAdmin() {
  const orders = await prisma.order.findMany({ orderBy: { createdAt: "desc" }, include: { items: true } });
  return (
    <main>
      <h1 className="font-display text-5xl">Orders</h1>
      <ul className="mt-6 space-y-4">
        {orders.map((order) => (
          <li key={order.id} className="border border-line p-4">
            <p className="font-display text-2xl">{order.number} · {formatCents(order.totalCents)}</p>
            <p className="text-sm text-muted">{order.email} · {order.items.map((item) => item.name).join(", ")}</p>
            <form action={updateOrder} className="mt-3 flex flex-wrap gap-2">
              <input type="hidden" name="id" value={order.id} />
              <select name="status" defaultValue={order.status} className="border border-line bg-ink p-2">
                {statuses.map((status) => <option key={status}>{status}</option>)}
              </select>
              <input name="trackingNumber" defaultValue={order.trackingNumber ?? ""} placeholder="Tracking number" className="border border-line bg-transparent p-2" />
              <input name="trackingUrl" defaultValue={order.trackingUrl ?? ""} placeholder="Tracking URL" className="border border-line bg-transparent p-2" />
              <button className="bg-lime px-3 text-ink" type="submit">Update</button>
            </form>
          </li>
        ))}
      </ul>
    </main>
  );
}
