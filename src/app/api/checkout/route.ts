import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { cartWithItems } from "@/lib/cart";
import { prisma } from "@/lib/prisma";
import { priceCart } from "@/lib/orders";
import { getStripe } from "@/lib/stripe";

const addressSchema = z.object({
  name: z.string().min(1),
  line1: z.string().min(1),
  line2: z.string().optional(),
  city: z.string().min(1),
  region: z.string().min(1),
  postal: z.string().min(1),
  country: z.string().min(2).max(2),
  email: z.string().email(),
  code: z.string().optional(),
});

export async function POST(request: Request) {
  const stripe = getStripe();
  if (!stripe) return NextResponse.json({ error: "Stripe is not configured" }, { status: 503 });
  const parsed = addressSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Check the shipping address" }, { status: 400 });
  const cart = await cartWithItems();
  if (!cart?.items.length) return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
  const session = await auth();
  const priced = await priceCart(
    prisma,
    cart.items.map((item) => ({ variantId: item.variantId, quantity: item.quantity })),
    parsed.data.code,
  );
  const number = `VC-${Date.now().toString(36).toUpperCase()}`;
  const order = await prisma.order.create({
    data: {
      number,
      userId: session?.user?.id,
      email: parsed.data.email.toLowerCase(),
      status: "PENDING",
      subtotalCents: priced.subtotalCents,
      discountCents: priced.discountCents,
      shippingCents: priced.shippingCents,
      totalCents: priced.totalCents,
      discountId: priced.discountId,
      supplier: priced.lines.some((line) => line.supplier === "cj") ? "cj" : "manual",
      shipName: parsed.data.name,
      shipLine1: parsed.data.line1,
      shipLine2: parsed.data.line2,
      shipCity: parsed.data.city,
      shipRegion: parsed.data.region,
      shipPostal: parsed.data.postal,
      shipCountry: parsed.data.country.toUpperCase(),
      items: {
        create: priced.lines.map((line) => ({
          variantId: line.variantId,
          name: line.name,
          sku: line.sku,
          quantity: line.quantity,
          unitCents: line.unitCents,
        })),
      },
    },
  });
  const origin = process.env.AUTH_URL ?? new URL(request.url).origin;
  const checkout = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: order.email,
    success_url: `${origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/checkout`,
    metadata: { orderId: order.id },
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: priced.totalCents - priced.shippingCents,
          product_data: {
            name: `Voltcart order ${number}`,
            description: priced.lines.map((line) => `${line.quantity} × ${line.name}`).join(", "),
          },
        },
      },
      ...(priced.shippingCents
        ? [{
            quantity: 1,
            price_data: {
              currency: "usd",
              unit_amount: priced.shippingCents,
              product_data: { name: "Shipping" },
            },
          }]
        : []),
    ],
  });
  await prisma.order.update({ where: { id: order.id }, data: { stripeSessionId: checkout.id } });
  if (!checkout.url) return NextResponse.json({ error: "Stripe did not return a checkout URL" }, { status: 502 });
  return NextResponse.json({ url: checkout.url });
}
