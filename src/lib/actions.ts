"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { auth, signIn, signOut } from "./auth";
import { getOrCreateCart } from "./cart";
import { prisma } from "./prisma";
import { complete, heuristicTrendScore } from "./ai";
import { getSupplier } from "./suppliers";
import { cjSupplier } from "./suppliers/cj";

export async function signUp(formData: FormData) {
  const parsed = z.object({
    name: z.string().min(1),
    email: z.string().email(),
    password: z.string().min(8),
  }).safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) redirect("/signup");
  const email = parsed.data.email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) redirect("/login");
  await prisma.user.create({
    data: { email, name: parsed.data.name, passwordHash: await bcrypt.hash(parsed.data.password, 12) },
  });
  await signIn("credentials", { email, password: parsed.data.password, redirectTo: "/account" });
}

export async function signInPassword(formData: FormData) {
  await signIn("credentials", {
    email: String(formData.get("email") || ""),
    password: String(formData.get("password") || ""),
    redirectTo: "/account",
  });
}

export async function sendMagicLink(formData: FormData) {
  await signIn("resend", { email: String(formData.get("email") || ""), redirectTo: "/account" });
}

export async function signOutAction() {
  await signOut({ redirectTo: "/" });
}

export async function addToCart(formData: FormData) {
  const variantId = String(formData.get("variantId") || "");
  const quantity = Number(formData.get("quantity") || 1);
  const variant = await prisma.variant.findUnique({ where: { id: variantId } });
  if (!variant || quantity < 1 || quantity > variant.inventory) return;
  const cart = await getOrCreateCart();
  await prisma.cartItem.upsert({
    where: { cartId_variantId: { cartId: cart.id, variantId } },
    create: { cartId: cart.id, variantId, quantity },
    update: { quantity: { increment: quantity } },
  });
  revalidatePath("/cart");
  redirect("/cart");
}

export async function updateCartItem(formData: FormData) {
  const id = String(formData.get("id") || "");
  const quantity = Number(formData.get("quantity") || 0);
  if (quantity <= 0) await prisma.cartItem.delete({ where: { id } });
  else await prisma.cartItem.update({ where: { id }, data: { quantity } });
  revalidatePath("/cart");
}

export async function toggleWishlist(productId: string) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const existing = await prisma.wishlistItem.findUnique({
    where: { userId_productId: { userId: session.user.id, productId } },
  });
  if (existing) await prisma.wishlistItem.delete({ where: { id: existing.id } });
  else await prisma.wishlistItem.create({ data: { userId: session.user.id, productId } });
  revalidatePath("/wishlist");
}

export async function saveAddress(formData: FormData) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  await prisma.address.create({
    data: {
      userId: session.user.id,
      name: String(formData.get("name") || ""),
      line1: String(formData.get("line1") || ""),
      line2: String(formData.get("line2") || "") || null,
      city: String(formData.get("city") || ""),
      region: String(formData.get("region") || ""),
      postal: String(formData.get("postal") || ""),
      country: String(formData.get("country") || "").toUpperCase(),
      isDefault: true,
    },
  });
  revalidatePath("/account/addresses");
}

async function requireAdmin() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") redirect("/login");
  return session;
}

export async function saveProduct(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  const data = {
    name: String(formData.get("name") || ""),
    slug: String(formData.get("slug") || ""),
    description: String(formData.get("description") || ""),
    seoTitle: String(formData.get("seoTitle") || "") || null,
    seoDescription: String(formData.get("seoDescription") || "") || null,
    categoryId: String(formData.get("categoryId") || ""),
    active: formData.get("active") === "on",
  };
  const priceCents = Math.round(Number(formData.get("price") || 0) * 100);
  const inventory = Number(formData.get("inventory") || 0);
  if (id) {
    await prisma.product.update({ where: { id }, data });
    await prisma.variant.updateMany({ where: { productId: id }, data: { priceCents, inventory } });
  } else {
    await prisma.product.create({
      data: {
        ...data,
        art: "beam",
        variants: { create: { sku: `SKU-${Date.now()}`, name: "Default", priceCents, inventory } },
      },
    });
  }
  revalidatePath("/admin/products");
}

export async function updateOrder(formData: FormData) {
  await requireAdmin();
  await prisma.order.update({
    where: { id: String(formData.get("id")) },
    data: {
      status: formData.get("status") as "PAID" | "FULFILLING" | "SHIPPED" | "DELIVERED" | "CANCELLED",
      trackingNumber: String(formData.get("trackingNumber") || "") || null,
      trackingUrl: String(formData.get("trackingUrl") || "") || null,
    },
  });
  revalidatePath("/admin/orders");
}

export async function saveDiscount(formData: FormData) {
  await requireAdmin();
  await prisma.discountCode.upsert({
    where: { code: String(formData.get("code") || "").toUpperCase() },
    create: {
      code: String(formData.get("code") || "").toUpperCase(),
      percentOff: Number(formData.get("percentOff") || 0),
      active: true,
    },
    update: { percentOff: Number(formData.get("percentOff") || 0), active: formData.get("active") === "on" },
  });
  revalidatePath("/admin/discounts");
}

export async function writeDescription(productId: string) {
  await requireAdmin();
  const product = await prisma.product.findUnique({ where: { id: productId }, include: { category: true, variants: true } });
  if (!product) return;
  const prompt = `Write a product description and an SEO title and meta description for ${product.name} in ${product.category.name}. Price starts at $${((product.variants[0]?.priceCents ?? 0) / 100).toFixed(2)}. Return JSON {"description","seoTitle","seoDescription"}.`;
  const text = await complete("You write catalog copy for Voltcart. Return only JSON.", prompt);
  if (!text) throw new Error("Set OPENAI_API_KEY to generate copy.");
  const json = JSON.parse(text.replace(/```json|```/g, "")) as { description: string; seoTitle: string; seoDescription: string };
  await prisma.product.update({
    where: { id: productId },
    data: { description: json.description, seoTitle: json.seoTitle, seoDescription: json.seoDescription },
  });
  revalidatePath("/admin/products");
}

export async function scoreCatalog() {
  await requireAdmin();
  const products = await prisma.product.findMany({ include: { variants: true } });
  for (const product of products) {
    const variant = product.variants[0];
    let score = heuristicTrendScore({
      priceCents: variant?.priceCents ?? 0,
      costCents: Math.round((variant?.priceCents ?? 0) * 0.45),
      inventory: variant?.inventory ?? 0,
    });
    const ai = await complete(
      "Score dropshipping products from 0 to 100. Return only the integer.",
      `${product.name}. Price ${variant?.priceCents}. Inventory ${variant?.inventory}. Current score ${score}.`,
    );
    if (ai && Number.isFinite(Number(ai))) score = Math.max(0, Math.min(100, Number(ai)));
    await prisma.product.update({ where: { id: product.id }, data: { trendScore: score } });
  }
  revalidatePath("/admin");
}

export async function importSupplierProducts(formData: FormData) {
  await requireAdmin();
  const query = String(formData.get("query") || "");
  const supplier = process.env.CJ_API_KEY ? cjSupplier : getSupplier();
  const imported = await supplier.importProducts(query);
  for (const item of imported) {
    const category = await prisma.category.upsert({
      where: { slug: item.categoryName.toLowerCase().replace(/[^a-z0-9]+/g, "-") },
      create: { name: item.categoryName, slug: item.categoryName.toLowerCase().replace(/[^a-z0-9]+/g, "-") },
      update: {},
    });
    const slug = item.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 60);
    await prisma.product.upsert({
      where: { slug },
      create: {
        slug,
        name: item.name,
        description: item.description || item.name,
        art: item.image || "beam",
        categoryId: category.id,
        supplier: "cj",
        supplierProductId: item.supplierProductId,
        trendScore: heuristicTrendScore({
          priceCents: item.variants[0]?.priceCents ?? 0,
          costCents: Math.round((item.variants[0]?.priceCents ?? 0) * 0.6),
          inventory: item.variants[0]?.inventory ?? 0,
        }),
        variants: {
          create: item.variants.map((variant) => ({
            sku: variant.sku,
            name: variant.name,
            priceCents: variant.priceCents,
            inventory: variant.inventory,
            supplierVariantId: variant.supplierVariantId,
          })),
        },
      },
      update: { supplierProductId: item.supplierProductId, supplier: "cj" },
    });
  }
  revalidatePath("/admin/products");
}

export async function syncSupplierStock() {
  await requireAdmin();
  const supplier = getSupplier();
  const variants = await prisma.variant.findMany({ where: { supplierVariantId: { not: null } } });
  const updates = await supplier.syncPriceStock(variants.map((variant) => variant.sku));
  for (const update of updates) {
    await prisma.variant.update({ where: { sku: update.sku }, data: { priceCents: update.priceCents, inventory: update.inventory } });
  }
  revalidatePath("/admin/products");
}

export async function syncTracking() {
  await requireAdmin();
  const supplier = getSupplier();
  const orders = await prisma.order.findMany({ where: { supplierOrderId: { not: null }, status: { in: ["PAID", "FULFILLING", "SHIPPED"] } } });
  const updates = await supplier.syncTracking(orders.map((order) => order.supplierOrderId!).filter(Boolean));
  for (const update of updates) {
    if (!update.trackingNumber) continue;
    await prisma.order.updateMany({
      where: { supplierOrderId: update.externalId },
      data: { trackingNumber: update.trackingNumber, trackingUrl: update.trackingUrl, status: "SHIPPED" },
    });
  }
  revalidatePath("/admin/orders");
}
