// src/app/items/page.tsx
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { db } from "@/lib/prisma"

function money(cents: number) {
  return (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" })
}

export default async function ItemsListPage() {
  const jar = await cookies()
  const businessId = jar.get("sessionBusinessId")?.value
  if (!businessId) redirect("/signup?mode=LOGIN")

  const [biz, items] = await Promise.all([
    db.business.findUnique({ where: { id: businessId }, select: { name: true } }),
    db.item.findMany({
      where: { businessId, active: true },
      orderBy: [{ type: "asc" }, { name: "asc" }],
      select: { id: true, name: true, type: true, priceCents: true, stockQty: true, lowStockAt: true },
    }),
  ])

  const products = items.filter((i) => i.type === "PRODUCT")
  const services = items.filter((i) => i.type === "SERVICE")

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold">Products & Services</h1>
        <p className="text-sm text-gray-500">{biz?.name ?? "Business"} — active items</p>
      </header>

      <section className="rounded-lg border bg-white p-4 shadow-sm">
        <h2 className="mb-2 font-semibold">Services</h2>
        {services.length === 0 ? (
          <div className="text-sm text-gray-500">No services.</div>
        ) : (
          <ul className="divide-y">
            {services.map((s) => (
              <li key={s.id} className="flex items-center justify-between py-2 text-sm">
                <div className="font-medium">{s.name}</div>
                <div className="text-gray-600">{money(s.priceCents)}</div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-lg border bg-white p-4 shadow-sm">
        <h2 className="mb-2 font-semibold">Products</h2>
        {products.length === 0 ? (
          <div className="text-sm text-gray-500">No products.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-[640px] w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500">
                  <th className="px-3 py-2">Name</th>
                  <th className="px-3 py-2">Price</th>
                  <th className="px-3 py-2">Stock</th>
                  <th className="px-3 py-2">Low @</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {products.map((p) => (
                  <tr key={p.id}>
                    <td className="px-3 py-2">{p.name}</td>
                    <td className="px-3 py-2">{money(p.priceCents)}</td>
                    <td className="px-3 py-2">{p.stockQty ?? 0}</td>
                    <td className="px-3 py-2">{p.lowStockAt ?? 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
