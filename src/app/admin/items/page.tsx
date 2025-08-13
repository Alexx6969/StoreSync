// src/app/admin/items/page.tsx
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import { db } from "@/lib/prisma"

type PageProps = {
  searchParams?: { q?: string }
}

function money(cents: number) {
  return (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" })
}

export default async function AdminItemsPage({ searchParams }: PageProps) {
  // -------- OWNER GUARD ----------
  const jar = await cookies()
  const role = jar.get("sessionRole")?.value
  const businessId = jar.get("sessionBusinessId")?.value
  if (role !== "OWNER" || !businessId) {
    redirect(`/signup?mode=LOGIN&role=OWNER&next=${encodeURIComponent("/admin/items")}`)
  }

  // -------- DATA ----------
  const q = (searchParams?.q || "").trim()
  const [biz, products] = await Promise.all([
    db.business.findUnique({ where: { id: businessId }, select: { name: true } }),
    db.item.findMany({
      where: {
        businessId,
        type: "PRODUCT",
        ...(q
          ? {
              name: { contains: q, mode: "insensitive" as const },
            }
          : {}),
      },
      orderBy: [{ active: "desc" }, { createdAt: "desc" }],
      select: {
        id: true,
        name: true,
        priceCents: true,
        stockQty: true,
        lowStockAt: true,
        active: true,
        createdAt: true,
      },
    }),
  ])

  // -------- HELPERS ----------
  async function refreshAll() {
    // Revalidate all views that show products
    revalidatePath("/admin/items")
    revalidatePath("/pos")
    revalidatePath("/items")
  }

  // -------- SERVER ACTIONS ----------
  async function createProduct(formData: FormData) {
    "use server"
    const jar = await cookies()
    const role = jar.get("sessionRole")?.value
    const businessId = jar.get("sessionBusinessId")?.value
    if (role !== "OWNER" || !businessId) redirect("/signup?mode=LOGIN&role=OWNER")

    const name = String(formData.get("name") || "").trim()
    const price = Number(formData.get("price") || 0)
    const stock = Number(formData.get("stockQty") || 0)
    const lowAt = Number(formData.get("lowStockAt") || 0)

    if (!name || Number.isNaN(price) || price < 0) return

    await db.item.create({
      data: {
        businessId,
        name,
        type: "PRODUCT",
        priceCents: Math.round(price * 100),
        stockQty: Math.max(0, stock),
        lowStockAt: Math.max(0, lowAt),
        active: true,
      },
    })

    await refreshAll()
  }

  async function updateProduct(formData: FormData) {
    "use server"
    const jar = await cookies()
    const role = jar.get("sessionRole")?.value
    if (role !== "OWNER") redirect("/signup?mode=LOGIN&role=OWNER")

    const id = String(formData.get("id") || "")
    const name = String(formData.get("name") || "").trim()
    const price = Number(formData.get("price") || 0)
    const stock = Number(formData.get("stockQty") || 0)
    const lowAt = Number(formData.get("lowStockAt") || 0)
    const active = formData.get("active") === "on"

    if (!id || !name || Number.isNaN(price) || price < 0) return

    await db.item.update({
      where: { id },
      data: {
        name,
        priceCents: Math.round(price * 100),
        stockQty: Math.max(0, stock),
        lowStockAt: Math.max(0, lowAt),
        active,
      },
    })

    await refreshAll()
  }

  async function deleteProduct(formData: FormData) {
    "use server"
    const jar = await cookies()
    const role = jar.get("sessionRole")?.value
    if (role !== "OWNER") redirect("/signup?mode=LOGIN&role=OWNER")

    const id = String(formData.get("id") || "")
    if (!id) return

    await db.item.delete({ where: { id } })
    await refreshAll()
  }

  // -------- UI ----------
  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold">Product Management</h1>
        <p className="text-sm text-gray-500">
          {biz?.name ?? "Business"} — add, update, archive, and manage stock.
        </p>
      </header>

      {/* Create Product */}
      <section className="rounded-lg border bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-semibold">Add Product</h2>
        <form action={createProduct} className="grid gap-3 md:grid-cols-6">
          <input
            name="name"
            placeholder="Product name"
            required
            className="md:col-span-2 rounded border p-2"
          />
          <input
            name="price"
            type="number"
            min={0}
            step="0.01"
            placeholder="Price (e.g., 9.99)"
            required
            className="rounded border p-2"
          />
          <input
            name="stockQty"
            type="number"
            min={0}
            placeholder="Stock"
            className="rounded border p-2"
          />
          <input
            name="lowStockAt"
            type="number"
            min={0}
            placeholder="Low stock @"
            className="rounded border p-2"
          />
          <div className="md:col-span-6 flex justify-end">
            <button className="rounded bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
              Add Product
            </button>
          </div>
        </form>
      </section>

      {/* Search + Count */}
      <section className="rounded-lg border bg-white p-4 shadow-sm">
        <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-semibold">Products</h2>
          <div className="text-sm text-gray-500">{products.length} total</div>
        </div>

        <form className="mb-3" method="get">
          <input
            name="q"
            defaultValue={q}
            placeholder="Search by name…"
            className="w-full max-w-md rounded border p-2 text-sm"
          />
        </form>

        {products.length === 0 ? (
          <div className="rounded-md border border-dashed p-8 text-center text-sm text-gray-500">
            {q ? "No matching products." : "No products yet. Add your first product above."}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-[780px] w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500">
                  <th className="px-3 py-2">Edit</th>
                  <th className="px-3 py-2">Preview</th>
                  <th className="px-3 py-2"></th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {products.map((p) => {
                  const low = typeof p.lowStockAt === "number" ? p.lowStockAt : 0
                  const isLow =
                    typeof p.stockQty === "number" && p.stockQty <= low && p.active

                  return (
                    <tr key={p.id} className={isLow ? "bg-amber-50" : ""}>
                      {/* Edit form */}
                      <td className="px-3 py-2 align-top">
                        <form action={updateProduct} className="flex flex-wrap items-center gap-2">
                          <input type="hidden" name="id" value={p.id} />
                          <input
                            name="name"
                            defaultValue={p.name}
                            className="w-44 rounded border p-1.5"
                          />
                          <input
                            name="price"
                            type="number"
                            step="0.01"
                            min={0}
                            defaultValue={(p.priceCents ?? 0) / 100}
                            className="w-28 rounded border p-1.5 text-right"
                          />
                          <input
                            name="stockQty"
                            type="number"
                            min={0}
                            defaultValue={p.stockQty ?? 0}
                            className="w-24 rounded border p-1.5 text-right"
                          />
                          <input
                            name="lowStockAt"
                            type="number"
                            min={0}
                            defaultValue={p.lowStockAt ?? 0}
                            className="w-24 rounded border p-1.5 text-right"
                          />
                          <label className="inline-flex items-center gap-2 px-2">
                            <input type="checkbox" name="active" defaultChecked={p.active} />
                            <span className="text-xs text-gray-600">Active</span>
                          </label>
                          <button className="rounded bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800">
                            Save
                          </button>
                        </form>
                      </td>

                      {/* Preview */}
                      <td className="px-3 py-2 align-top">
                        <div className="font-medium">{p.name}</div>
                        <div className="text-xs text-gray-500">
                          {money(p.priceCents)} • Stock: {p.stockQty ?? 0} (low @ {p.lowStockAt ?? 0})
                        </div>
                        <div className="mt-1">
                          {p.active ? (
                            <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs text-emerald-800">Active</span>
                          ) : (
                            <span className="rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-700">Archived</span>
                          )}
                        </div>
                      </td>

                      {/* Delete */}
                      <td className="px-3 py-2 align-top">
                        <form action={deleteProduct}>
                          <input type="hidden" name="id" value={p.id} />
                          <button
                            className="rounded border px-2 py-1 text-xs text-rose-700 hover:bg-rose-50"
                            title="Delete product"
                          >
                            Delete
                          </button>
                        </form>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
