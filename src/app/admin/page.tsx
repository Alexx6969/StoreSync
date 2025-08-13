// src/app/admin/page.tsx
import { cookies, headers } from "next/headers"
import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import { db } from "@/lib/prisma"
import bcrypt from "bcryptjs"
import { randomUUID } from "crypto"

function money(cents: number) {
  return (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" })
}

export default async function AdminPage() {
  const jar = await cookies()
  const role = jar.get("sessionRole")?.value
  const businessId = jar.get("sessionBusinessId")?.value
  const userId = jar.get("sessionUserId")?.value

  if (role !== "OWNER" || !businessId || !userId) {
    redirect(`/signup?mode=LOGIN&role=OWNER&next=${encodeURIComponent("/admin")}`)
  }

  const [biz, owner, itemsCount, employees, recentTx] = await Promise.all([
    db.business.findUnique({ where: { id: businessId }, select: { id: true, name: true, joinCode: true, ownerPortalKey: true } }),
    db.user.findUnique({ where: { id: userId }, select: { id: true, name: true, email: true } }),
    db.item.count({ where: { businessId } }),
    db.user.findMany({ where: { businessId, role: "EMPLOYEE" }, select: { id: true, name: true, email: true, createdAt: true }, orderBy: { createdAt: "desc" }, take: 10 }),
    db.transaction.findMany({ where: { businessId }, orderBy: { occurredAt: "desc" }, take: 6, select: { id: true, totalCents: true, occurredAt: true } }),
  ])

  if (!biz || !owner) redirect("/signup?mode=LOGIN&role=OWNER")

  const h = headers()
  const base = `${h.get("x-forwarded-proto") || "http"}://${h.get("host")}`
  const magicAdminLink = `${base}/api/admin/use-portal-key?key=${encodeURIComponent(biz.ownerPortalKey)}`

  async function rotateJoinCode() {
    "use server"
    const jar = await cookies()
    const role = jar.get("sessionRole")?.value
    const businessId = jar.get("sessionBusinessId")?.value
    if (role !== "OWNER" || !businessId) redirect("/signup?mode=LOGIN&role=OWNER&next=/admin")
    await db.business.update({ where: { id: businessId }, data: { joinCode: randomUUID() } })
    revalidatePath("/admin")
  }

  async function rotatePortalKey() {
    "use server"
    const jar = await cookies()
    const role = jar.get("sessionRole")?.value
    const businessId = jar.get("sessionBusinessId")?.value
    if (role !== "OWNER" || !businessId) redirect("/signup?mode=LOGIN&role=OWNER&next=/admin")
    const newKey = randomUUID()
    await db.business.update({ where: { id: businessId }, data: { ownerPortalKey: newKey } })
    jar.set("ownerPortalKey", "", { path: "/", expires: new Date(0) })
    revalidatePath("/admin")
  }

  async function addEmployee(formData: FormData) {
    "use server"
    const jar = await cookies()
    const role = jar.get("sessionRole")?.value
    const businessId = jar.get("sessionBusinessId")?.value
    if (role !== "OWNER" || !businessId) redirect("/signup?mode=LOGIN&role=OWNER&next=/admin")

    const name = String(formData.get("name") || "").trim()
    const email = String(formData.get("email") || "").trim().toLowerCase()
    const password = String(formData.get("password") || "")
    if (!name || !email || !password) return

    const hashedPassword = await bcrypt.hash(password, 10)
    await db.user.create({
      data: { name, email, password: hashedPassword, role: "EMPLOYEE", businessId },
    })

    revalidatePath("/admin")
  }

  async function removeEmployee(formData: FormData) {
    "use server"
    const jar = await cookies()
    const role = jar.get("sessionRole")?.value
    if (role !== "OWNER") redirect("/signup?mode=LOGIN&role=OWNER&next=/admin")

    const id = String(formData.get("id") || "")
    if (!id) return
    await db.user.delete({ where: { id } })
    revalidatePath("/admin")
  }

  async function signOutEverywhere() {
    "use server"
    const jar = await cookies()
    jar.set("sessionBusinessId", "", { path: "/", expires: new Date(0) })
    jar.set("sessionUserId", "", { path: "/", expires: new Date(0) })
    jar.set("sessionRole", "", { path: "/", expires: new Date(0) })
    jar.set("ownerPortalKey", "", { path: "/", expires: new Date(0) })
    redirect("/signup")
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold">Admin Portal</h1>
        <p className="text-sm text-gray-500">{biz.name} · Owner: {owner.name} ({owner.email})</p>
      </header>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card label="Catalog Items" value={String(itemsCount)} />
        <Card label="Employees" value={String(employees.length)} />
        <Card label="Last Sale" value={recentTx[0] ? money(recentTx[0].totalCents) : "$0.00"} />
        <Card label="Business ID" value={biz.id.slice(0, 8) + "…"} />
      </div>

      {/* Admin link + join code */}
      <section className="rounded-lg border bg-white p-4 shadow-sm">
        <h2 className="mb-2 font-semibold">Owner Access</h2>
        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <div className="text-xs text-gray-500 mb-1">Magic Admin Link</div>
            <div className="rounded border bg-gray-50 p-2 text-sm break-all">{magicAdminLink}</div>
            <form action={rotatePortalKey} className="mt-2">
              <button className="rounded bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700">
                Rotate Admin Link
              </button>
            </form>
          </div>
          <div>
            <div className="text-xs text-gray-500 mb-1">Employee Join Code</div>
            <div className="rounded border bg-gray-50 p-2 text-sm">{biz.joinCode}</div>
            <form action={rotateJoinCode} className="mt-2">
              <button className="rounded border px-3 py-1.5 text-xs hover:bg-gray-50">Regenerate Join Code</button>
            </form>
          </div>
        </div>
      </section>

      {/* Catalog + quick links */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-lg border bg-white p-4 shadow-sm">
          <h2 className="mb-2 font-semibold">Catalog</h2>
          <p className="text-sm text-gray-600">Add products/services, set prices, manage stock.</p>
          <div className="mt-3 flex gap-2">
            <a href="/admin/items" className="rounded bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700">Manage Items</a>
            <a href="/pos" className="rounded border px-3 py-2 text-sm hover:bg-gray-50">Open POS</a>
          </div>
        </section>

        {/* Employees */}
        <section className="rounded-lg border bg-white p-4 shadow-sm">
          <h2 className="mb-2 font-semibold">Employees</h2>
          <form action={addEmployee} className="grid gap-2 md:grid-cols-3">
            <input name="name" placeholder="Full name" className="rounded border p-2" required />
            <input name="email" type="email" placeholder="Email" className="rounded border p-2" required />
            <input name="password" type="password" placeholder="Temp password" className="rounded border p-2" required />
            <div className="md:col-span-3 flex justify-end">
              <button className="rounded bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800">Add Employee</button>
            </div>
          </form>

          <div className="mt-4">
            <div className="text-sm text-gray-600 mb-2">Recent (up to 10)</div>
            {employees.length === 0 ? (
              <div className="text-sm text-gray-500">No employees yet.</div>
            ) : (
              <ul className="divide-y">
                {employees.map((e) => (
                  <li key={e.id} className="flex items-center justify-between py-2">
                    <div>
                      <div className="font-medium">{e.name || "(no name)"}</div>
                      <div className="text-xs text-gray-500">{e.email}</div>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <span>{new Date(e.createdAt).toLocaleDateString()}</span>
                      <form action={removeEmployee}>
                        <input type="hidden" name="id" value={e.id} />
                        <button className="rounded border px-2 py-1 hover:bg-gray-50 text-rose-700">Remove</button>
                      </form>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      {/* Danger zone */}
      <section className="rounded-lg border bg-white p-4 shadow-sm">
        <h2 className="mb-2 font-semibold text-rose-600">Danger Zone</h2>
        <form action={signOutEverywhere}>
          <button className="rounded border border-rose-300 px-3 py-2 text-sm text-rose-700 hover:bg-rose-50">
            Sign out everywhere (clear owner session)
          </button>
        </form>
      </section>
    </div>
  )
}

function Card({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border bg-white p-4 shadow-sm">
      <div className="text-xs uppercase tracking-wide text-gray-500">{label}</div>
      <div className="mt-1 text-2xl font-bold">{value}</div>
    </div>
  )
}
