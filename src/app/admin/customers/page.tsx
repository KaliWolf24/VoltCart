import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const metadata = { title: "Customers" };

export default async function CustomersPage() {
  const users = await prisma.user.findMany({ include: { _count: { select: { orders: true } } }, orderBy: { email: "asc" } });
  return (
    <main>
      <h1 className="font-display text-5xl">Customers</h1>
      <ul className="mt-6 divide-y divide-line">
        {users.map((user) => (
          <li key={user.id} className="flex justify-between py-3">
            <span>{user.name} · {user.email}</span>
            <span className="font-mono text-xs">{user.role} · {user._count.orders} orders</span>
          </li>
        ))}
      </ul>
    </main>
  );
}
