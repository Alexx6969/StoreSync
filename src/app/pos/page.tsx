// src/app/pos/page.tsx
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import { db } from "@/lib/prisma"

type CartLine = {
  id: string
  name: string
  unitCents: number
  qty: number
  type: "PRODUCT" | "SERVICE"
}
type Filters = { q: string; type: "ALL" | "PRODUCT" | "SERVICE" }

function money(cents: number) {
  return (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" })
}

function parseFilters(sp?: { [k: string]: string | string[] | undefined }): Filters {
  const q = (typeof sp?.q === "string" ? sp.q : "").trim()
  const rawType = typeof sp?.type === "string" ? sp.type.toUpperCase() : "ALL"
  const type: Filters["type"] = rawType === "PRODUCT" || rawType === "SERVICE" ? rawType : "ALL"
  return { q, type }
}

/* ---------- Cookie helpers (READ-ONLY in render) ---------- */
function readCart(): CartLine[] {
  const jar = cookies()
  const raw = jar.get("cart")?.value
  if (!raw) return []
  try {
    const arr = JSON.parse(raw) as CartLine[]
    if (!Array.isArray(arr)) return []
    return arr.filter(
      (l) =>
        typeof l?.id === "string" &&
        typeof l?.name === "string" &&
        typeof l?.unitCents === "number" &&
        typeof l?.qty === "number" &&
        (l?.type === "PRODUCT" || l?.type === "SERVICE")
    )
  } catch {
    return []
  }
}

/* ---------- These 2 are called ONLY from server actions ---------- */
function writeCart(lines: CartLine[]) {
  const jar = cookies()
  jar.set("cart", JSON.stringify(lines), {
    path: "/",
    httpOnly: false, // safe summary only
    sameSite: "lax",
    maxAge: 60 * 60 * 8, // 8h
  })
}
function clearCartCookie() {
  const jar = cookies()
  jar.set("cart", "", { path: "/", expires: new Date(0) })
}

export default async function POSPage({
  searchParams,
}: {
  searchParams?: Record<string, string | string[] | undefined>
}) {
  // ---------- Session guard ----------
  const jar = await cookies()
  const businessId = jar.get("sessionBusinessId")?.value
  const userId = jar.get("sessionUserId")?.value ?? null
  if (!businessId) redirect("/signup?mode=LOGIN")

  const filters = parseFilters(searchParams)

  // ---------- Data ----------
  const [biz, items] = await Promise.all([
    db.business.findUnique({ where: { id: businessId }, select: { name: true } }),
    db.item.findMany({
      where: {
        businessId,
        active: true,
        ...(filters.type === "ALL" ? {} : { type: filters.type }),
        ...(filters.q
          ? { name: { contains: filters.q, mode: "insensitive" as const } }
          : {}),
      },
      orderBy: [{ type: "asc" }, { name: "asc" }],
      select: { id: true, name: true, type: true, priceCents: true },
    }),
  ])

  // ---------- Server actions ----------
  async function addToCart(formData: FormData) {
    "use server"
    const bizId = cookies().get("sessionBusinessId")?.value
    if (!bizId) redirect("/signup?mode=LOGIN")

    const id = String(formData.get("itemId") || "")
    const qty = Math.max(1, Number(formData.get("qty") || 1))

    const item = await db.item.findFirst({
      where: { id, businessId: bizId, active: true },
      select: { id: true, name: true, type: true, priceCents: true },
    })
    if (!item) return

    const lines = readCart()
    const idx = lines.findIndex((l) => l.id === item.id)
    if (idx >= 0) lines[idx].qty += qty
    else
      lines.push({
        id: item.id,
        name: item.name,
        unitCents: item.priceCents,
        qty,
        type: item.type as "PRODUCT" | "SERVICE",
      })

    writeCart(lines)
    revalidatePath("/pos")
  }

  async function changeQty(formData: FormData) {
    "use server"
    const id = String(formData.get("id") || "")
    const delta = Number(formData.get("delta") || 0)
    const lines = readCart()
    const idx = lines.findIndex((l) => l.id === id)
    if (idx < 0) return
    lines[idx].qty = Math.max(1, lines[idx].qty + delta)
    writeCart(lines)
    revalidatePath("/pos")
  }

  async function removeLine(formData: FormData) {
    "use server"
    const id = String(formData.get("id") || "")
    const lines = readCart().filter((l) => l.id !== id)
    writeCart(lines)
    revalidatePath("/pos")
  }

  async function clearCart() {
    "use server"
    clearCartCookie()
    revalidatePath("/pos")
  }

  async function checkout(formData: FormData) {
    "use server"
    const jar = cookies()
    const bizId = jar.get("sessionBusinessId")?.value
    const uId = jar.get("sessionUserId")?.value ?? null
    if (!bizId) redirect("/signup?mode=LOGIN")

    const method = String(formData.get("method") || "CASH") as "CASH" | "CARD" | "PAYPAL"
    const taxPct = Math.max(0, Number(formData.get("taxPct") || 0))
    const discountUsd = Math.max(0, Number(formData.get("discountUsd") || 0))

    const lines = readCart()
    if (lines.length === 0) return

    const subtotal = lines.reduce((sum, l) => sum + l.unitCents * l.qty, 0)
    const tax = Math.round((subtotal * taxPct) / 100)
    const discount = Math.round(discountUsd * 100)
    const total = Math.max(0, subtotal + tax - discount)

    const tx = await db.transaction.create({
      data: {
        businessId: bizId,
        userId: uId,
        subtotalCents: subtotal,
        taxCents: tax,
        discountCents: discount,
        totalCents: total,
        items: {
          create: lines.map((l) => ({
            itemId: l.id,
            nameSnapshot: l.name,
            unitPriceCents: l.unitCents,
            quantity: l.qty,
            lineTotalCents: l.unitCents * l.qty,
          })),
        },
        payments: { create: { method, amountCents: total } },
      },
      select: { id: true },
    })

    // decrement stock for products with numeric stock
    await Promise.all(
      lines
        .filter((l) => l.type === "PRODUCT")
        .map(async (l) => {
          const curr = await db.item.findUnique({
            where: { id: l.id },
            select: { stockQty: true },
          })
          if (typeof curr?.stockQty === "number") {
            await db.item.update({
              where: { id: l.id },
              data: { stockQty: Math.max(0, curr.stockQty - l.qty) },
            })
          }
        })
    )

    clearCartCookie()
    // set ephemeral success cookie (READ in render, cleared via server action)
    cookies().set("posSuccess", `OK:${tx.id}`, { path: "/", maxAge: 15, sameSite: "lax" })
    revalidatePath("/dashboard")
    revalidatePath("/pos")
    revalidatePath("/items")
  }

  // NEW: server action to dismiss success banner (fixes cookie error)
  async function dismissSuccess() {
    "use server"
    cookies().set("posSuccess", "", { path: "/", expires: new Date(0) })
    revalidatePath("/pos")
  }

  // ---------- Derived (cart + totals) ----------
  const cart = readCart()
  const subtotal = cart.reduce((sum, l) => sum + l.unitCents * l.qty, 0)
  const successCookie = jar.get("posSuccess")?.value ?? ""
  const successTxId = successCookie.startsWith("OK:") ? successCookie.slice(3) : null

  // ---------- UI ----------
  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="rounded-xl bg-gradient-to-r from-indigo-600 to-fuchsia-600 p-4 text-white shadow">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-bold tracking-tight">Point of Sale</h1>
            <p className="text-white/80 text-sm">{biz?.name ?? "Business"} · Ring sales fast</p>
          </div>
          <div className="text-xs text-white/75">
            {cart.length} item{cart.length === 1 ? "" : "s"} in cart · Subtotal {money(subtotal)}
          </div>
        </div>
      </header>

      {successTxId && (
        <div className="rounded-md border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-900 flex items-center justify-between gap-3">
          <div>
            ✅ Sale completed! <span className="font-medium">Transaction ID:</span> {successTxId}
            <a href="/dashboard" className="ml-3 underline hover:no-underline">
              View dashboard
            </a>
          </div>
          <form action={dismissSuccess}>
            <button className="rounded border border-emerald-300 bg-white px-2 py-1 text-xs hover:bg-emerald-50">
              Dismiss
            </button>
          </form>
        </div>
      )}

      {/* Filters + Search */}
      <section className="rounded-lg border bg-white p-3 shadow-sm">
        <form method="get" className="grid gap-3 sm:grid-cols-[1fr_auto_auto]">
          <input
            name="q"
            defaultValue={filters.q}
            placeholder="Search products/services…"
            className="rounded border px-3 py-2 text-sm"
            aria-label="Search catalog"
          />
          <div className="flex items-center gap-2">
            <label className="text-sm">
              <input
                type="radio"
                name="type"
                value="ALL"
                defaultChecked={filters.type === "ALL"}
                className="mr-1"
              />
              All
            </label>
            <label className="text-sm">
              <input
                type="radio"
                name="type"
                value="PRODUCT"
                defaultChecked={filters.type === "PRODUCT"}
                className="mr-1"
              />
              Products
            </label>
            <label className="text-sm">
              <input
                type="radio"
                name="type"
                value="SERVICE"
                defaultChecked={filters.type === "SERVICE"}
                className="mr-1"
              />
              Services
            </label>
          </div>
          <button className="rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800">
            Apply
          </button>
        </form>
      </section>

      {/* Layout: Catalog + Cart */}
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        {/* Catalog */}
        <section className="rounded-lg border bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Catalog</h2>
            <div className="text-xs text-gray-500">{items.length} available</div>
          </div>

          {items.length === 0 ? (
            <div className="rounded border border-dashed p-8 text-center text-sm text-gray-500">
              No active items. Ask an owner to add some in <b>Admin → Items</b>.
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((it) => (
                <div
                  key={it.id}
                  className="rounded-lg border p-3 transition hover:shadow-sm"
                  aria-label={`${it.name} card`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-medium">{it.name}</div>
                      <div className="text-xs text-gray-500 mt-0.5">{it.type}</div>
                    </div>
                    <div className="text-sm font-semibold">{money(it.priceCents)}</div>
                  </div>
                  <form action={addToCart} className="mt-3 flex items-center gap-2">
                    <input type="hidden" name="itemId" value={it.id} />
                    <label className="text-xs text-gray-600" htmlFor={`qty-${it.id}`}>
                      Qty
                    </label>
                    <input
                      id={`qty-${it.id}`}
                      name="qty"
                      type="number"
                      min={1}
                      defaultValue={1}
                      className="w-20 rounded border p-1.5 text-sm"
                    />
                    <button className="ml-auto rounded bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700">
                      Add to cart
                    </button>
                  </form>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Cart */}
        <aside className="rounded-lg border bg-white p-4 shadow-sm lg:sticky lg:top-4 h-fit">
          <h2 className="mb-2 font-semibold">Cart</h2>

          {cart.length === 0 ? (
            <div className="rounded border border-dashed p-6 text-center text-sm text-gray-500">
              Your cart is empty.
            </div>
          ) : (
            <>
              <ul className="divide-y">
                {cart.map((l) => (
                  <li key={l.id} className="py-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-medium">{l.name}</div>
                        <div className="text-xs text-gray-500">
                          {l.type} · {money(l.unitCents)} each
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold">{money(l.unitCents * l.qty)}</div>
                        <div className="mt-1 flex items-center justify-end gap-1">
                          <form action={changeQty}>
                            <input type="hidden" name="id" value={l.id} />
                            <input type="hidden" name="delta" value={-1} />
                            <button
                              className="rounded border px-2 py-0.5 text-xs hover:bg-gray-50"
                              title="Decrease"
                              aria-label={`Decrease quantity for ${l.name}`}
                            >
                              −
                            </button>
                          </form>
                          <div className="mx-1 min-w-[2ch] text-center text-sm">{l.qty}</div>
                          <form action={changeQty}>
                            <input type="hidden" name="id" value={l.id} />
                            <input type="hidden" name="delta" value={1} />
                            <button
                              className="rounded border px-2 py-0.5 text-xs hover:bg-gray-50"
                              title="Increase"
                              aria-label={`Increase quantity for ${l.name}`}
                            >
                              +
                            </button>
                          </form>
                          <form action={removeLine}>
                            <input type="hidden" name="id" value={l.id} />
                            <button
                              className="ml-2 rounded border px-2 py-0.5 text-xs text-rose-700 hover:bg-rose-50"
                              title="Remove"
                              aria-label={`Remove ${l.name}`}
                            >
                              Remove
                            </button>
                          </form>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              <form action={clearCart} className="mt-3">
                <button className="rounded border px-3 py-1.5 text-xs hover:bg-gray-50">Clear cart</button>
              </form>

              {/* Totals + Checkout */}
              <div className="mt-4 rounded-lg bg-gray-50 p-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Subtotal</span>
                  <span className="font-medium">{money(subtotal)}</span>
                </div>

                <form action={checkout} className="mt-3 space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <label className="text-sm">
                      <span className="block text-gray-600">Tax %</span>
                      <input
                        name="taxPct"
                        type="number"
                        min={0}
                        step="0.01"
                        defaultValue={0}
                        className="mt-1 w-full rounded border p-1.5 text-sm"
                      />
                    </label>
                    <label className="text-sm">
                      <span className="block text-gray-600">Discount $</span>
                      <input
                        name="discountUsd"
                        type="number"
                        min={0}
                        step="0.01"
                        defaultValue={0}
                        className="mt-1 w-full rounded border p-1.5 text-sm"
                      />
                    </label>
                  </div>

                  <fieldset className="text-sm">
                    <legend className="mb-1 text-gray-600">Payment</legend>
                    <div className="flex items-center gap-3">
                      <label>
                        <input type="radio" name="method" value="CASH" defaultChecked className="mr-1" />
                        Cash
                      </label>
                      <label>
                        <input type="radio" name="method" value="CARD" className="mr-1" />
                        Card
                      </label>
                      <label>
                        <input type="radio" name="method" value="PAYPAL" className="mr-1" />
                        PayPal
                      </label>
                    </div>
                  </fieldset>

                  <button className="w-full rounded bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
                    Complete sale
                  </button>
                </form>
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  )
}
