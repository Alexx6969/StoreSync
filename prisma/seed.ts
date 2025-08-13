// prisma/seed.ts
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function main() {
  // create owner + business (demo)
  const owner = await prisma.user.upsert({
    where: { email: "owner@example.com" },
    update: {},
    create: {
      email: "owner@example.com",
      password: "hashed-demo", // put a real hash if you want
      name: "Demo Owner",
      role: "OWNER",
    },
  });

  const biz = await prisma.business.upsert({
    where: { ownerId: owner.id },
    update: {},
    create: { name: "Demo Business", ownerId: owner.id },
  });

  await prisma.item.createMany({
    data: [
      { businessId: biz.id, name: "Basic Wash", type: "SERVICE",  priceCents: 2500 },
      { businessId: biz.id, name: "Shampoo",    type: "PRODUCT",  priceCents: 1099, stockQty: 25, lowStockAt: 5 },
    ],
    // remove skipDuplicates to avoid older client errors
  });
}

main().finally(() => prisma.$disconnect());
