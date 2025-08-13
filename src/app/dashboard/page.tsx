// src/app/dashboard/page.tsx
import { db } from "@/lib/prisma";
import { cookies } from "next/headers";

function money(cents: number) {
  return (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
}

export default async function DashboardPage() {
  const jar = await cookies();
  const userName = jar.get("sessionUserId")?.value
    ? (await db.user.findUnique({
        where: { id: jar.get("sessionUserId")!.value },
        select: { name: true },
      }))?.name ?? null
    : null;

  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const end = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);

  const [salesAgg, txCount, appts, recent] = await Promise.all([
    db.transaction.aggregate({ _sum: { totalCents: true }, where: { occurredAt: { gte: start, lt: end } } }),
    db.transaction.count({ where: { occurredAt: { gte: start, lt: end } } }),
    db.appointment.count({ where: { startsAt: { gte: start, lt: end } } }),
    db.transaction.findMany({
      orderBy: { occurredAt: "desc" },
      take: 5,
      select: { id: true, totalCents: true, occurredAt: true, user: { select: { name: true } } },
    }),
  ]);

  const salesCents = salesAgg._sum.totalCents ?? 0;

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold">Hello{userName ? `, ${userName}` : ""} 👋</h1>
        <p className="text-sm text-gray-500">Here’s what’s happening today.</p>
      </header>

      <div className="grid gap-4 md:grid-cols-3">
        <Card title="Sales Today" value={money(salesCents)} />
        <Card title="Transactions" value={String(txCount)} />
        <Card title="Appointments" value={String(appts)} />
      </div>

      <section className="rounded-lg border bg-white p-4 shadow-sm">
        <h2 className="mb-2 font-semibold">Recent Transactions</h2>
        {recent.length === 0 ? (
          <div className="text-sm text-gray-500">No transactions yet.</div>
        ) : (
          <ul className="divide-y">
            {recent.map((t) => (
              <li key={t.id} className="flex items-center justify-between py-2 text-sm">
                <div>
                  <div className="font-medium">{money(t.totalCents)}</div>
                  <div className="text-xs text-gray-500">
                    {new Date(t.occurredAt).toLocaleString()}
                  </div>
                </div>
                <div className="text-xs text-gray-500">Cashier: {t.user?.name ?? "—"}</div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Card({ title, value }: { title: string; value: string }) {
  return (
    <div className="rounded-lg border bg-white p-4 shadow-sm">
      <div className="text-xs uppercase tracking-wide text-gray-500">{title}</div>
      <div className="mt-1 text-2xl font-bold">{value}</div>
    </div>
  );
}
