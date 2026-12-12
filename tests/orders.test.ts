import { describe, expect, it } from "vitest";
import { PrismaClient } from "@prisma/client";
import Stripe from "stripe";
import { quoteTotals } from "../src/lib/money";
import { markOrderPaid, priceCart } from "../src/lib/orders";

const prisma = new PrismaClient();

describe("quoteTotals", () => {
  it("applies a percent discount and free shipping over $150", () => {
    expect(quoteTotals(20000, 10)).toEqual({ subtotalCents: 20000, discountCents: 2000, shippingCents: 0, totalCents: 18000 });
  });
  it("charges shipping under $150", () => {
    expect(quoteTotals(4000, 0).shippingCents).toBe(800);
  });
});

describe("paid orders", () => {
  it("marks an order paid once and decrements inventory", async () => {
    const suffix = Date.now().toString();
    const category = await prisma.category.create({ data: { name: `Test ${suffix}`, slug: `test-${suffix}` } });
    const product = await prisma.product.create({
      data: {
        slug: `widget-${suffix}`,
        name: "Widget",
        description: "A test widget",
        art: "beam",
        categoryId: category.id,
        variants: { create: { sku: `W-${suffix}`, name: "One", priceCents: 2500, inventory: 3 } },
      },
      include: { variants: true },
    });
    const priced = await priceCart(prisma, [{ variantId: product.variants[0].id, quantity: 2 }]);
    expect(priced.totalCents).toBe(2500 * 2 + 800);
    const order = await prisma.order.create({
      data: {
        number: `T-${suffix}`,
        email: `buyer-${suffix}@example.com`,
        subtotalCents: priced.subtotalCents,
        shippingCents: priced.shippingCents,
        totalCents: priced.totalCents,
        shipName: "Buyer",
        shipLine1: "1 Main",
        shipCity: "Austin",
        shipRegion: "TX",
        shipPostal: "78701",
        shipCountry: "US",
        items: { create: priced.lines.map((line) => ({ variantId: line.variantId, name: line.name, sku: line.sku, quantity: line.quantity, unitCents: line.unitCents })) },
      },
    });
    await markOrderPaid(prisma, order.id, `cs_test_${suffix}`);
    await markOrderPaid(prisma, order.id, `cs_test_${suffix}`);
    const variant = await prisma.variant.findUnique({ where: { id: product.variants[0].id } });
    const paid = await prisma.order.findUnique({ where: { id: order.id } });
    expect(variant?.inventory).toBe(1);
    expect(paid?.status).toBe("FULFILLING");
    expect(paid?.supplierOrderId).toContain("manual-");
  });

  it("rejects a bad Stripe signature", () => {
    const stripe = new Stripe("sk_test_123");
    expect(() => stripe.webhooks.constructEvent("{}", "t=1,v1=bad", "whsec_test")).toThrow();
  });
});
