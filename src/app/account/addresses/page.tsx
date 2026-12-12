import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { saveAddress } from "@/lib/actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Addresses" };

export default async function AddressesPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const addresses = await prisma.address.findMany({ where: { userId: session.user.id } });
  return (
    <main className="mx-auto max-w-xl px-5 py-10">
      <h1 className="font-display text-5xl">Addresses</h1>
      <ul className="mt-4 space-y-2">{addresses.map((address) => <li key={address.id}>{address.name}, {address.line1}, {address.city}</li>)}</ul>
      <form action={saveAddress} className="mt-6 grid gap-2">
        {["name", "line1", "line2", "city", "region", "postal", "country"].map((name) => (
          <input key={name} name={name} placeholder={name} required={name !== "line2"} className="border border-line bg-transparent p-3" />
        ))}
        <button className="bg-lime px-4 py-3 text-ink" type="submit">Save address</button>
      </form>
    </main>
  );
}
