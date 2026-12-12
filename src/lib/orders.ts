import { Prisma, PrismaClient } from "@prisma/client";
import { quoteTotals } from "./money";
import { sendOrderEmail } from "./email";
import { fulfillPaidOrder } from "./suppliers";

type Db = PrismaClient | Prisma.TransactionClient;

export async function markOrderPaid(db: PrismaClient, orderId: string, stripeSessionId: string) {
  const order = await db.$transaction(async (tx) => {
    const current = await tx.order.findUnique({ where: { id: orderId }, include: { items: true } });
    if (!current) throw new Error("Order not found");
    if (current.status !== "PENDING") return current;

    for (const item of current.items) {
      if (!item.variantId) continue;
      const variant = await tx.variant.findUnique({ where: { id: item.variantId } });
      if (!variant || variant.inventory < item.quantity) {
        throw new Error(`Not enough inventory for ${item.sku}`);
      }
      await tx.variant.update({
        where: { id: variant.id },
        data: { inventory: { decrement: item.quantity } },
      });
    }

    return tx.order.update({
      where: { id: orderId },
      data: { status: "PAID", stripeSessionId },
      include: { items: true },
    });
  });

  if (order.status === "PAID") {
    await sendOrderEmail(order).catch((error) => {
      console.error("Order email failed", error);
    });
    await fulfillPaidOrder(order).catch((error) => {
      console.error("Supplier fulfillment failed", error);
    });
  }
  return order;
}

export async function priceCart(
  db: Db,
  lines: { variantId: string; quantity: number }[],
  code?: string | null,
) {
  if (!lines.length) throw new Error("Cart is empty");
  const variants = await db.variant.findMany({
    where: { id: { in: lines.map((line) => line.variantId) } },
    include: { product: true },
  });
  const byId = new Map(variants.map((variant) => [variant.id, variant]));
  let subtotalCents = 0;
  const priced = lines.map((line) => {
    const variant = byId.get(line.variantId);
    if (!variant || !variant.product.active) throw new Error("A product in the cart is no longer available");
    if (line.quantity < 1 || line.quantity > 9) throw new Error("Quantity must be between 1 and 9");
    if (variant.inventory < line.quantity) throw new Error(`Not enough inventory for ${variant.sku}`);
    subtotalCents += variant.priceCents * line.quantity;
    return {
      variantId: variant.id,
      name: `${variant.product.name} — ${variant.name}`,
      sku: variant.sku,
      quantity: line.quantity,
      unitCents: variant.priceCents,
      supplier: variant.product.supplier,
      supplierVariantId: variant.supplierVariantId,
    };
  });
  let percentOff = 0;
  let discountId: string | null = null;
  if (code) {
    const discount = await db.discountCode.findUnique({ where: { code: code.toUpperCase() } });
    if (!discount || !discount.active) throw new Error("That discount code is not active");
    percentOff = discount.percentOff;
    discountId = discount.id;
  }
  return { lines: priced, discountId, ...quoteTotals(subtotalCents, percentOff) };
}
