import { db } from "@/lib/prisma"
import { notFound } from "next/navigation"
import { cookies } from "next/headers"

function money(cents: number) {
  return (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" })
}

export default async function ReceiptPage({ params }: { params: { id: string } }) {
  const cookieStore = await cookies()
  const businessId = cookieStore.get("sessionBusinessId")?.value
  if (!businessId) notFound()

  const tx = await db.transaction.findFirst({
    where: { id: params.id, businessId },
    include: {
      items: true,
      payments: true,
      business: true,
      user: { select: { name: true } },
    },
  })
  if (!tx) notFound()

  return (
    <html lang="en">
      <body className="p-6 bg-white text-slate-900">
        <div className="mx-auto max-w-md border rounded-lg p-5 shadow">
          <h1 className="text-xl font-bold text-center">{tx.business.name}</h1>
          <div className="text-center text-xs text-slate-500">Receipt #{tx.id.slice(0, 8)}</div>

          <div className="mt-4 text-sm">
            <div className="flex justify-between">
              <span>Date</span>
              <span>{new Date(tx.occurredAt).toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span>Cashier</span>
              <span>{tx.user?.name ?? "-"}</span>
            </div>
          </div>

          <hr className="my-4" />

          <div className="text-sm">
            {tx.items.map(
              (it: {
                id: string
                nameSnapshot: string
                quantity: number
                unitPriceCents: number
                lineTotalCents: number
              }) => (
                <div key={it.id} className="flex justify-between py-1">
                  <div>
                    <div className="font-medium">{it.nameSnapshot}</div>
                    <div className="text-xs text-slate-500">
                      {it.quantity} × {money(it.unitPriceCents)}
                    </div>
                  </div>
                  <div className="font-medium">{money(it.lineTotalCents)}</div>
                </div>
              )
            )}
          </div>

          <hr className="my-4" />

          <div className="space-y-1 text-sm">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{money(tx.subtotalCents)}</span>
            </div>
            <div className="flex justify-between">
              <span>Tax</span>
              <span>{money(tx.taxCents)}</span>
            </div>
            {tx.discountCents > 0 && (
              <div className="flex justify-between">
                <span>Discount</span>
                <span>-{money(tx.discountCents)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-semibold">
              <span>Total</span>
              <span>{money(tx.totalCents)}</span>
            </div>
          </div>

          <div className="mt-6 text-center text-xs text-slate-500">
            Thanks for your business!
          </div>
        </div>
      </body>
    </html>
  )
}
