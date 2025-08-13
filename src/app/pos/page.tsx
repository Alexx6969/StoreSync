// src/app/pos/page.tsx
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/prisma";

function money(cents: number) {
  return (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
}

export default async function POSPage() {
  const jar = cookies(); // ✅ not async
  const businessId = jar.get("sessionBusinessId")?.value;
  const userId = jar.get("sessionUserId")?.value || null;

  if (!businessId) redirect("/signup?mode=LOGIN");

  const [biz, items] = await Promise.all([
    db.business.findUnique({ where: { id: businessId }, select: { name: true } }),
    db.item.findMany({
      where: { businessId, active: true },
      orderBy: [{ type: "asc" }, { name: "asc" }],
      select: { id: true, name: true, type: true, priceCents: true },
    }),
  ]);

  // Server Action to ring a sale for one item
  async function ring(formData: FormData) {
    "use server";
    const jar = cookies(); // ✅ not async
    const businessId = jar.get("sessionBusinessId")?.value;
    const userId = jar.get("sessionUserId")?.value || null;
    if (!businessId) redirect("/signup?mode=LOGIN");

    const itemId = String(formData.get("itemId") ?? "");
    const qtyRaw = Number(formData.get("qty"));
    const qty = Number.isFinite(qtyRaw) && qtyRaw > 0 ? Math.floor(qtyRaw) : 1;

    const item = await db.item.findFirst({ where: { id: itemId, businessId, active: true } });
    if (!item) return;

    const unit = item.priceCents;
    const line = unit * qty;
    const subtotal = line;
    const tax = 0;
    const discount = 0;
    const total = subtotal + tax - discount;

    await db.transaction.create({
      data: {
        businessId,
        userId,
        subtotalCents: subtotal,
        taxCents: tax,
        discountCents: discount,
        totalCents: total,
        items: {
          create: {
            itemId: item.id,
            nameSnapshot: item.name,
            unitPriceCents: unit,
            quantity: qty,
            lineTotalCents: line,
          },
        },
        payments: { create: { method: "CASH", amountCents: total } },
      },
    });

    revalidatePath("/dashboard");
    revalidatePath("/pos");
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold">POS</h1>
        <p className="text-sm text-gray-500">{biz?.name ?? "Business"} — Quick sale per item</p>
      </header>

      <section className="rounded-lg border bg-white p-4 shadow-sm">
        <h2 className="mb-2 font-semibold">Catalog</h2>
        {items.length === 0 ? (
          <div className="text-sm text-gray-500">
            No active items. Ask an owner to add some in Admin → Items.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((it) => (
              <div key={it.id} className="rounded border p-3">
                <div className="flex items-baseline justify-between">
                  <div className="font-medium">{it.name}</div>
                  <div className="text-xs text-gray-500">{it.type}</div>
                </div>
                <div className="mt-1 text-sm text-gray-600">{money(it.priceCents)}</div>
                <form action={ring} className="mt-3 flex items-center gap-2">
                  <input type="hidden" name="itemId" value={it.id} />
                  <input
                    name="qty"
                    type="number"
                    min={1}
                    defaultValue={1}
                    className="w-20 rounded border p-1.5 text-sm"
                  />
                  <button className="rounded bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700">
                    Add Sale
                  </button>
                </form>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
