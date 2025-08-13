import { db } from "@/lib/prisma"

export default async function DashboardPage() {
  const today = new Date()
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const end = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1)

  // Aggregate data for KPIs
  const [salesToday, txCount, appts] = await Promise.all([
    db.transaction.aggregate({
      _sum: { totalCents: true },
      where: { occurredAt: { gte: start, lt: end } },
    }),
    db.transaction.count({
      where: { occurredAt: { gte: start, lt: end } },
    }),
    db.appointment.count({
      where: { startsAt: { gte: start, lt: end } },
    }),
  ])

  const totalSales =
    ((salesToday._sum.totalCents ?? 0) / 100).toFixed(2)

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>

      {/* KPI Cards */}
      <div className="grid md:grid-cols-3 gap-4">
        <div className="border p-4 rounded">
          <div className="text-sm text-gray-500">Sales Today</div>
          <div className="text-2xl font-bold">${totalSales}</div>
        </div>

        <div className="border p-4 rounded">
          <div className="text-sm text-gray-500">Transactions</div>
          <div className="text-2xl font-bold">{txCount}</div>
        </div>

        <div className="border p-4 rounded">
          <div className="text-sm text-gray-500">Appointments Today</div>
          <div className="text-2xl font-bold">{appts}</div>
        </div>
      </div>
    </div>
  )
}
