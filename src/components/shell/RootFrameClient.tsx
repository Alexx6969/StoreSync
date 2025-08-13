// src/components/shell/RootFrameClient.tsx
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  LayoutDashboard, ShoppingCart, Package, Users,
  Calendar, BarChart3, Settings, Shield, Menu, X, LogOut
} from "lucide-react";

type NavItem = { href: string; label: string; icon: string; active?: boolean };

const ICONS: Record<string, React.ComponentType<any>> = {
  LayoutDashboard, ShoppingCart, Package, Users, Calendar, BarChart3, Settings, Shield,
};

export default function RootFrameClient({
  children,
  nav,
  role,
  userName,
  businessName,
}: {
  children: React.ReactNode;
  nav: NavItem[];
  role: string | null;
  userName: string | null;
  businessName: string | null;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const hideSidebar = ["/signup", "/login"].includes(pathname);

  const finalNav = useMemo<NavItem[]>(() => {
    const base = nav.map((n) => ({
      ...n,
      active: pathname === n.href || pathname.startsWith(n.href + "/"),
    }));
    if (role === "OWNER") base.push({ href: "/admin", label: "Admin", icon: "Shield" });
    return base;
  }, [nav, pathname, role]);

  const handleAdminClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (role === "OWNER") return; // proceed normally
    e.preventDefault();
    router.push(`/signup?mode=LOGIN&role=OWNER&next=${encodeURIComponent("/admin")}`);
  };

  if (hideSidebar) return <main>{children}</main>;

  return (
    <div className="grid min-h-screen grid-rows-[auto_1fr] bg-gradient-to-b from-indigo-50/70 to-white lg:grid-cols-[270px_1fr] lg:grid-rows-1">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-72 transform border-r bg-white/80 shadow-sm backdrop-blur transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
        aria-label="Primary"
      >
        <div className="flex items-center justify-between gap-2 p-4">
          <Link href="/dashboard" className="flex items-baseline gap-2">
            <span className="text-2xl font-black tracking-tight">
              <span className="rounded bg-indigo-600 px-2 py-1 text-white">Store</span>
              <span className="ml-1 text-indigo-700">Sync</span>
            </span>
          </Link>
          <button className="rounded p-2 hover:bg-gray-100 lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-3">
          <div className="rounded-xl border bg-white p-4 shadow-sm">
            <div className="text-xs uppercase tracking-wide text-gray-500">Business</div>
            <div className="mt-1 truncate font-semibold">{businessName ?? "—"}</div>
            <div className="mt-1 text-xs text-gray-500">Hello{userName ? `, ${userName}` : ""}</div>
          </div>
        </div>

        <nav className="mt-4 space-y-1 px-2">
          {finalNav.map((n) => {
            const Icon = ICONS[n.icon] ?? LayoutDashboard;
            const base =
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors";
            const state = n.active
              ? "bg-indigo-600 text-white shadow"
              : "text-gray-700 hover:bg-gray-50 hover:text-gray-900";
            const cls = `${base} ${state}`;

            if (n.href === "/admin") {
              return (
                <a key={n.href} href="/admin" className={cls} onClick={handleAdminClick}>
                  <Icon className="h-4 w-4" />
                  {n.label}
                </a>
              );
            }
            return (
              <Link key={n.href} href={n.href} className={cls} onClick={() => setOpen(false)}>
                <Icon className="h-4 w-4" />
                {n.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto p-3">
          <form action="/api/auth/logout" method="post">
            <button className="flex w-full items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-gray-50">
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </form>
        </div>
      </aside>

      {/* Top bar on mobile */}
      <header className="flex h-14 items-center justify-between border-b bg-white px-3 lg:hidden">
        <button className="rounded p-2 hover:bg-gray-100" onClick={() => setOpen(true)} aria-label="Open menu">
          <Menu className="h-5 w-5" />
        </button>
        <div className="truncate text-sm text-gray-600">
          {businessName ? `${businessName} — ` : ""}Hello{userName ? `, ${userName}` : ""}
        </div>
        <div className="w-6" />
      </header>

      {/* Content */}
      <main className="p-4 lg:p-8">{children}</main>
    </div>
  );
}
