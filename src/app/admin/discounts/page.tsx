import { prisma } from "@/lib/prisma";
import { saveDiscount } from "@/lib/actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Discounts" };

export default async function DiscountsPage() {
  const codes = await prisma.discountCode.findMany({ orderBy: { code: "asc" } });
  return (
    <main>
      <h1 className="font-display text-5xl">Discount codes</h1>
      <ul className="mt-6 space-y-3">
        {codes.map((code) => (
          <li key={code.id}>
            <form action={saveDiscount} className="flex flex-wrap gap-2">
              <input name="code" defaultValue={code.code} className="border border-line bg-transparent p-2" />
              <input name="percentOff" type="number" defaultValue={code.percentOff} className="w-24 border border-line bg-transparent p-2" />
              <label className="text-sm"><input name="active" type="checkbox" defaultChecked={code.active} /> Active</label>
              <button className="border border-line px-3" type="submit">Save</button>
            </form>
          </li>
        ))}
      </ul>
      <form action={saveDiscount} className="mt-6 flex gap-2">
        <input name="code" placeholder="CODE" required className="border border-line bg-transparent p-2" />
        <input name="percentOff" type="number" placeholder="%" required className="w-24 border border-line bg-transparent p-2" />
        <input type="hidden" name="active" value="on" />
        <button className="bg-lime px-3 text-ink" type="submit">Add</button>
      </form>
    </main>
  );
}
