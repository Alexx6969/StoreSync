// scripts/backfill-owner-portal-key.ts
import { PrismaClient } from "@prisma/client";
import { randomUUID } from "crypto";

const db = new PrismaClient();

async function main() {
  // Find all businesses missing the key
  const missing = await db.business.findMany({
    where: { ownerPortalKey: null },
    select: { id: true, name: true },
  });

  if (missing.length === 0) {
    console.log("Nothing to backfill. All businesses already have ownerPortalKey.");
    return;
  }

  console.log(`Backfilling ownerPortalKey for ${missing.length} business(es)...`);

  for (const b of missing) {
    let attempts = 0;
    while (attempts < 3) {
      try {
        await db.business.update({
          where: { id: b.id },
          data: { ownerPortalKey: randomUUID() },
        });
        console.log(`✓ ${b.name} (${b.id})`);
        break;
      } catch (err: any) {
        // Rare: unique collision (extremely unlikely with UUID). Retry up to 3 times.
        attempts++;
        if (attempts >= 3) {
          console.error(`✗ Failed for ${b.name} (${b.id}):`, err?.message || err);
        }
      }
    }
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
