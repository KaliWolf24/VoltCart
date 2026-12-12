import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const catalog = [
  ["drift-beam-mini", "Drift Beam Mini", "Light", "beam", "A pocket projector for late rooms.", 7200, 48, 180],
  ["halo-charge-puck", "Halo Charge Puck", "Power", "puck", "A wireless charge puck for the desk.", 3400, 80, 96],
  ["nimbus-carry-bottle", "Nimbus Carry Bottle", "Carry", "bottle", "A leak-resistant bottle for travel days.", 2800, 60, 74],
  ["arc-sling-2l", "Arc Sling 2L", "Carry", "sling", "A two-liter sling with a short strap.", 5800, 30, 61],
  ["lumen-fold-keys", "Lumen Fold Keys", "Desk", "keys", "A folding keyboard for a small desk.", 9600, 22, 55],
  ["pulse-loop-set", "Pulse Loop Set", "Train", "pulse", "Three resistance loops for travel training.", 2200, 100, 49],
  ["volt-crew-sock", "Volt Crew Sock", "Wear", "sock", "A cushioned crew sock sold as a pair.", 2600, 70, 33],
  ["aero-clip-lamp", "Aero Clip Lamp", "Light", "lamp", "A clip lamp for a headboard or shelf.", 1900, 40, 28],
] as const;

async function main() {
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? "ChangeMeNow!";
  const admin = await prisma.user.upsert({
    where: { email: "admin@voltcart.com" },
    update: {},
    create: {
      email: "admin@voltcart.com",
      name: "Voltcart Admin",
      role: "ADMIN",
      passwordHash: await bcrypt.hash(adminPassword, 12),
    },
  });
  await prisma.discountCode.upsert({
    where: { code: "WELCOME10" },
    update: { active: true, percentOff: 10 },
    create: { code: "WELCOME10", percentOff: 10, active: true },
  });
  for (const [slug, name, categoryName, art, description, price, inventory, score] of catalog) {
    const category = await prisma.category.upsert({
      where: { slug: categoryName.toLowerCase() },
      update: {},
      create: { name: categoryName, slug: categoryName.toLowerCase() },
    });
    await prisma.product.upsert({
      where: { slug },
      update: { trendScore: score, description },
      create: {
        slug,
        name,
        description,
        seoTitle: name,
        seoDescription: description,
        art,
        categoryId: category.id,
        trendScore: score,
        supplier: "manual",
        variants: {
          create: [
            { sku: `${slug}-std`, name: "Standard", priceCents: price, inventory },
            { sku: `${slug}-plus`, name: "Plus", priceCents: price + 800, inventory: Math.max(5, Math.floor(inventory / 2)) },
          ],
        },
      },
    });
  }
  console.log(`Seeded admin ${admin.email}`);
}

main().finally(() => prisma.$disconnect());
