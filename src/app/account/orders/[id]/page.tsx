import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatCents } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const { id } = await params;
  const order = await prisma.order.findUnique({ where: { id }, include: { items: true } });
  if (!order || (order.userId !== session.user.id && session.user.role !== "ADMIN")) notFound();
  return (
    <main className="mx-auto max-w-xl px-5 py-10">
      <h1 className="font-display text-5xl">{order.number}</h1>
      <p className="mt-2">{order.status}</p>
      <p className="text-muted">{order.shipName}, {order.shipLine1}, {order.shipCity} {order.shipPostal}</p>
      {order.trackingNumber ? <p className="mt-2">Tracking {order.trackingNumber}</p> : null}
      <ul className="mt-6 space-y-2">{order.items.map((item) => <li key={item.id}>{item.quantity} × {item.name} · {formatCents(item.unitCents)}</li>)}</ul>
      <p className="mt-4 text-xl">{formatCents(order.totalCents)}</p>
    </main>
  );
}
