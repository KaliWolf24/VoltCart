import { cookies } from "next/headers";
import { auth } from "./auth";
import { prisma } from "./prisma";

const COOKIE = "voltcart_cart";

export async function getOrCreateCart() {
  const session = await auth();
  const jar = await cookies();
  if (session?.user?.id) {
    const existing = await prisma.cart.findUnique({ where: { userId: session.user.id } });
    if (existing) return existing;
    const token = jar.get(COOKIE)?.value;
    if (token) {
      const guest = await prisma.cart.findUnique({ where: { token } });
      if (guest) {
        return prisma.cart.update({ where: { id: guest.id }, data: { userId: session.user.id, token: null } });
      }
    }
    return prisma.cart.create({ data: { userId: session.user.id } });
  }
  const token = jar.get(COOKIE)?.value;
  if (token) {
    const guest = await prisma.cart.findUnique({ where: { token } });
    if (guest) return guest;
  }
  const created = await prisma.cart.create({ data: { token: crypto.randomUUID() } });
  jar.set(COOKIE, created.token!, { httpOnly: true, sameSite: "lax", path: "/" });
  return created;
}

export async function cartWithItems() {
  const cart = await getOrCreateCart();
  return prisma.cart.findUnique({
    where: { id: cart.id },
    include: { items: { include: { variant: { include: { product: true } } } } },
  });
}
