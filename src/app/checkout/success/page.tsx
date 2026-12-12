import { prisma } from "@/lib/prisma";
import { formatCents } from "@/lib/money";

export const dynamic = "force-dynamic";
export const metadata = { title: "Order confirmed" };

export default async function SuccessPage({ searchParams }: { searchParams: Promise<{ session_id?: string }> }) {
  const { session_id: sessionId } = await searchParams;
  const order = sessionId ? await prisma.order.findUnique({ where: { stripeSessionId: sessionId }, include: { items: true } }) : null;
  return (
    <main className="mx-auto max-w-xl px-5 py-10">
      <h1 className="font-display text-5xl">Payment received</h1>
      {order ? (
        <>
          <p className="mt-4">Order {order.number} is {order.status.toLowerCase()}.</p>
          <ul className="mt-4 space-y-2">{order.items.map((item) => <li key={item.id}>{item.quantity} × {item.name}</li>)}</ul>
          <p className="mt-4">{formatCents(order.totalCents)}</p>
        </>
      ) : <p className="mt-4 text-muted">Stripe is confirming this payment. Refresh in a moment if the order is not here yet.</p>}
    </main>
  );
}
