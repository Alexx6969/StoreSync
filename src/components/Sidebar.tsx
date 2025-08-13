"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

export default function Sidebar() {
  const pathname = usePathname()
  const noSidebarRoutes = ["/signup", "/login"]

  if (noSidebarRoutes.includes(pathname)) return null

  return (
    <aside className="border-r p-4 space-y-2">
      <h2 className="font-bold">StoreSync</h2>
      <nav className="flex flex-col gap-1 text-sm">
        <Link href="/dashboard">Dashboard</Link>
        <Link href="/pos">POS</Link>
        <Link href="/items">Products & Services</Link>
        <Link href="/customers">Customers</Link>
        <Link href="/appointments">Appointments</Link>
        <Link href="/reports">Reports</Link>
        <Link href="/settings">Settings</Link>
      </nav>
    </aside>
  )
}
