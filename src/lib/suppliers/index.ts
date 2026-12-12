import { prisma } from "../prisma";
import { cjSupplier } from "./cj";
import { manualSupplier } from "./manual";
import type { SupplierAdapter } from "./types";

export function getSupplier(): SupplierAdapter {
  return process.env.CJ_API_KEY ? cjSupplier : manualSupplier;
}

export async function fulfillPaidOrder(order: {
  id: string;
  number: string;
  supplier: string;
  shipName: string;
  shipLine1: string;
  shipCity: string;
  shipRegion: string;
  shipPostal: string;
  shipCountry: string;
  items: { sku: string; quantity: number; variantId: string | null }[];
}) {
  const supplier = order.supplier === "cj" && process.env.CJ_API_KEY ? cjSupplier : manualSupplier;
  const variants = await prisma.variant.findMany({
    where: { id: { in: order.items.map((item) => item.variantId).filter((id): id is string => Boolean(id)) } },
  });
  const byId = new Map(variants.map((variant) => [variant.id, variant]));
  const placed = await supplier.placeOrder({
    orderNumber: order.number,
    address: {
      name: order.shipName,
      line1: order.shipLine1,
      city: order.shipCity,
      region: order.shipRegion,
      postal: order.shipPostal,
      country: order.shipCountry,
    },
    lines: order.items.map((item) => ({
      sku: item.sku,
      quantity: item.quantity,
      supplierVariantId: item.variantId ? byId.get(item.variantId)?.supplierVariantId : null,
    })),
  });
  await prisma.order.update({
    where: { id: order.id },
    data: {
      supplier: supplier.id,
      supplierOrderId: placed.externalId,
      status: supplier.id === "manual" ? "FULFILLING" : "FULFILLING",
    },
  });
}
