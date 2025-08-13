"use client"

import "./globals.css"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { JSX, useEffect, useRef, useState } from "react"

/* ---------- inline icons (unchanged) ---------- */
type IconProps = React.SVGProps<SVGSVGElement>
const Icon = {
  Brand: (p: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...p}>
      <rect x="3" y="3" width="8" height="8" rx="2" stroke="currentColor" strokeWidth="1.5"/>
      <rect x="13" y="13" width="8" height="8" rx="2" stroke="currentColor" strokeWidth="1.5"/>
      <path d="M13 7h4a2 2 0 0 1 2 2v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  ),
  Dashboard: (p: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...p}>
      <path d="M3 12h8V3H3v9Zm10 9h8v-8h-8v8ZM3 21h8v-6H3v6Zm10-10h8V3h-8v8Z" stroke="currentColor" strokeWidth="1.5"/>
    </svg>
  ),
  POS: (p: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...p}>
      <path d="M4 7h16M6 7l2-4h8l2 4M7 14h3M7 18h6M4 7v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  Items: (p: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...p}>
      <path d="M4 7h16v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7Zm0 0 4-4h8l4 4M9 12h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  Customers: (p: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...p}>
      <path d="M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 20a6 6 0 0 1 16 0" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  ),
  Calendar: (p: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...p}>
      <path d="M7 3v4M17 3v4M3 9h18M5 7h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  ),
  Reports: (p: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...p}>
      <path d="M6 20h12a2 2 0 0 0 2-2V8l-6-5H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Zm0-9h12M6 7h7" stroke="currentColor" strokeWidth="1.5"/>
    </svg>
  ),
  Settings: (p: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...p}>
      <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm8.66-3a7.94 7.94 0 0 0-.14-1.5l2.06-1.6-2-3.46-2.46.8a8.12 8.12 0 0 0-2.6-1.5L13 1h-4l-.52 2.74a8.12 8.12 0 0 0-2.6 1.5l-2.46-.8-2 3.46L3.48 10c-.1.5-.16 1-.16 1.5s.06 1 .16 1.5l-2.06 1.6 2 3.46 2.46-.8a8.12 8.12 0 0 0 2.6 1.5L9 23h4l.52-2.74a8.12 8.12 0 0 0 2.6-1.5l2.46.8 2-3.46-2.06-1.6c.08-.5.14-1 .14-1.5Z" stroke="currentColor" strokeWidth="1.2"/>
    </svg>
  ),
  Logout: (p: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...p}>
      <path d="M15 17l5-5-5-5M20 12H9M12 21H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  Menu: (p: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...p}>
      <path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  ),
  Close: (p: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...p}>
      <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  ),
}

/* ---------- tiny helpers ---------- */
const parseCookies = () =>
  Object.fromEntries(
    document.cookie.split("; ").filter(Boolean).map((c) => {
      const [k, ...rest] = c.split("=")
      return [decodeURIComponent(k), decodeURIComponent(rest.join("="))]
    })
  )

/* ---------- accessible nav link (kept, but nicer active state) ---------- */
function NavLink({
  href,
  label,
  icon: Ico,
  current,
  onClick,
}: {
  href: string
  label: string
  icon: (p: IconProps) => JSX.Element
  current: boolean
  onClick?: () => void
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={current ? "page" : undefined}
      className={`group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition
      focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70
      ${current
        ? "bg-white/95 text-slate-900 shadow-sm border-l-2 border-indigo-400"
        : "text-white/85 hover:bg-white/10 hover:text-white"}`}
    >
      <Ico className={`h-5 w-5 ${current ? "text-indigo-600" : "text-white/80 group-hover:text-white"}`} />
      <span className="font-medium">{label}</span>
    </Link>
  )
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const noSidebarRoutes = ["/signup", "/login"]
  const hideSidebar = noSidebarRoutes.includes(pathname)

  useEffect(() => {
    document.title = "StoreSync"
  }, [])

  // Mobile slide-over state + a11y
  const [open, setOpen] = useState(false)
  const closeBtnRef = useRef<HTMLButtonElement | null>(null)
  useEffect(() => {
    if (open && closeBtnRef.current) closeBtnRef.current.focus()
    const onEsc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    window.addEventListener("keydown", onEsc)
    return () => window.removeEventListener("keydown", onEsc)
  }, [open])

  // Session role & business id from cookies
  const [role, setRole] = useState<string | null>(null)
  const [bizId, setBizId] = useState<string | null>(null)
  useEffect(() => {
    const c = parseCookies()
    setRole(c["sessionRole"] || null)
    setBizId(c["sessionBusinessId"] || null)
  }, [])
  const isOwner = role === "OWNER"

  // admin click: owner → /admin, otherwise bounce via login with next=/admin
  const handleAdminClick = (e?: React.MouseEvent) => {
    e?.preventDefault?.()
    if (isOwner) {
      window.location.assign("/admin")
    } else {
      window.location.assign(`/signup?mode=LOGIN&role=OWNER&next=${encodeURIComponent("/admin")}`)
    }
  }

  // copy biz id feedback
  const [copied, setCopied] = useState(false)
  const copyBiz = async () => {
    if (!bizId) return
    try {
      await navigator.clipboard.writeText(bizId)
      setCopied(true)
      setTimeout(() => setCopied(false), 1200)
    } catch {}
  }

  async function logout() {
    try { await fetch("/api/auth/logout", { method: "POST" }) } catch {}
    window.location.assign("/signup")
  }

  const SkipLink = () => (
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[100] focus:rounded-md focus:bg-black focus:px-3 focus:py-2 focus:text-white"
    >
      Skip to main content
    </a>
  )

  if (hideSidebar) {
    return (
      <html lang="en">
        <body className="min-h-screen">
          <SkipLink />
          <main id="main">{children}</main>
        </body>
      </html>
    )
  }

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/")

  const primary = [
    { href: "/dashboard", label: "Dashboard", icon: Icon.Dashboard },
    { href: "/pos", label: "POS", icon: Icon.POS },
    { href: "/items", label: "Products & Services", icon: Icon.Items },
    { href: "/customers", label: "Customers", icon: Icon.Customers },
    { href: "/appointments", label: "Appointments", icon: Icon.Calendar },
  ]
  const manage = [
    { href: "/reports", label: "Reports", icon: Icon.Reports },
    { href: "/settings", label: "Settings", icon: Icon.Settings },
  ]

  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50">
        <SkipLink />

        {/* Top bar (mobile/tablet) */}
        <div className="sticky top-0 z-40 flex items-center justify-between border-b bg-white/95 px-4 py-3 shadow-sm md:hidden">
          <button
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
            aria-controls="mobile-sidebar"
            aria-expanded={open}
            aria-label="Open menu"
          >
            <Icon.Menu className="h-5 w-5" />
            Menu
          </button>
          <div className="flex items-center gap-2">
            <Icon.Brand className="h-6 w-6 text-indigo-600" />
            <span className="text-base font-semibold">StoreSync</span>
          </div>
          <span className="rounded bg-slate-100 px-2 py-1 text-[10px] leading-none text-slate-600">MVP</span>
        </div>

        <div className="grid min-h-screen grid-cols-1 md:grid-cols-[270px_1fr]">
          {/* --------- SIDEBAR (desktop) --------- */}
          <aside
            className="relative hidden md:flex md:flex-col md:gap-4 md:border-r md:bg-gradient-to-b
                       md:from-indigo-700 md:via-indigo-700 md:to-indigo-800 md:text-white md:p-4"
            aria-label="Sidebar"
          >
            {/* soft glow */}
            <div className="pointer-events-none absolute inset-0 opacity-10"
                 style={{ background: "radial-gradient(600px 200px at 10% -10%, #fff, transparent)" }} />

            {/* Brand + role chip */}
            <div className="relative flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="grid h-9 w-9 place-items-center rounded-lg bg-white/90 font-bold text-indigo-700" aria-hidden>
                  S
                </div>
                <div>
                  <div className="text-lg font-bold tracking-tight">StoreSync</div>
                  <div className="mt-0.5 flex items-center gap-2">
                    <div className="text-[11px] text-white/70">POS & Management</div>
                    {role && (
                      <span className={`rounded px-1.5 py-0.5 text-[10px] ${isOwner ? "bg-emerald-400/20 text-emerald-100" : "bg-white/15 text-white/80"}`}>
                        {isOwner ? "Owner" : role}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Business ID chip w/ copy feedback */}
            {bizId && (
              <div className="relative rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-xs text-white/90" role="note" aria-label="Business ID">
                <div className="mb-1 font-semibold">Business ID</div>
                <div className="flex items-center justify-between">
                  <code className="truncate">{bizId}</code>
                  <button
                    onClick={copyBiz}
                    className="ml-2 inline-flex items-center gap-1 rounded bg-white/20 px-2 py-1 text-[11px] font-medium hover:bg-white/30"
                    title="Copy business ID"
                  >
                    {copied ? "Copied!" : "Copy"}
                  </button>
                </div>
              </div>
            )}

            {/* Primary nav */}
            <nav className="relative space-y-1 pt-1" aria-label="Primary">
              <div className="mb-2 text-[11px] uppercase tracking-wide text-white/60">Primary</div>
              {primary.map((n) => (
                <NavLink key={n.href} href={n.href} label={n.label} icon={n.icon} current={isActive(n.href)} />
              ))}
            </nav>

            {/* Management */}
            <nav className="relative space-y-1 pt-2" aria-label="Management">
              <div className="mb-2 mt-2 text-[11px] uppercase tracking-wide text-white/60">Management</div>

              {/* Admin item (owner -> link, others -> CTA) */}
              {isOwner ? (
                <NavLink href="/admin" label="Admin" icon={Icon.Settings} current={isActive("/admin")} />
              ) : (
                <button
                  onClick={handleAdminClick}
                  className="group flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-white/85 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                  aria-label="Go to Admin (owner login required)"
                >
                  <Icon.Settings className="h-5 w-5 text-white/80 group-hover:text-white" />
                  <span className="font-medium">Admin (Owner)</span>
                </button>
              )}

              {manage.map((n) => (
                <NavLink key={n.href} href={n.href} label={n.label} icon={n.icon} current={isActive(n.href)} />
              ))}
            </nav>

            {/* Footer */}
            <div className="mt-auto pt-2">
              <button
                onClick={logout}
                className="group inline-flex w-full items-center justify-center gap-2 rounded-lg border border-white/20 px-3 py-2 text-sm text-white/90 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                title="Log out"
              >
                <Icon.Logout className="h-5 w-5 text-white/80 group-hover:text-white" aria-hidden />
                <span className="font-medium">Log out</span>
              </button>
              <div className="mt-3 text-[10px] text-white/60">v0.1 • MVP build</div>
            </div>
          </aside>

          {/* --------- MOBILE SLIDE-OVER --------- */}
          {open && (
            <>
              <div
                className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[1px] md:hidden"
                onClick={() => setOpen(false)}
                aria-hidden="true"
              />
              <aside
                id="mobile-sidebar"
                role="dialog"
                aria-modal="true"
                aria-label="Mobile menu"
                className="fixed inset-y-0 left-0 z-50 flex w-80 max-w-[85%] flex-col gap-4 border-r bg-gradient-to-b
                           from-indigo-700 via-indigo-700 to-indigo-800 p-4 text-white shadow-2xl md:hidden"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Icon.Brand className="h-6 w-6 text-white" />
                    <span className="text-base font-semibold">StoreSync</span>
                  </div>
                  <button
                    ref={closeBtnRef}
                    onClick={() => setOpen(false)}
                    className="rounded-md border border-white/20 p-2 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                    aria-label="Close menu"
                  >
                    <Icon.Close className="h-5 w-5" />
                  </button>
                </div>

                {bizId && (
                  <div className="relative rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-xs text-white/90" role="note" aria-label="Business ID">
                    <div className="mb-1 font-semibold">Business ID</div>
                    <div className="flex items-center justify-between">
                      <code className="truncate">{bizId}</code>
                      <button
                        onClick={() => { copyBiz(); setOpen(true) }}
                        className="ml-2 inline-flex items-center gap-1 rounded bg-white/20 px-2 py-1 text-[11px] font-medium hover:bg-white/30"
                        title="Copy business ID"
                      >
                        {copied ? "Copied!" : "Copy"}
                      </button>
                    </div>
                  </div>
                )}

                <nav className="space-y-1" aria-label="Primary">
                  <div className="mb-2 text-[11px] uppercase tracking-wide text-white/60">Primary</div>
                  {primary.map((n) => (
                    <NavLink
                      key={n.href}
                      href={n.href}
                      label={n.label}
                      icon={n.icon}
                      current={isActive(n.href)}
                      onClick={() => setOpen(false)}
                    />
                  ))}
                </nav>

                <nav className="space-y-1 pt-2" aria-label="Management">
                  <div className="mb-2 mt-2 text-[11px] uppercase tracking-wide text-white/60">Management</div>
                  {isOwner ? (
                    <NavLink
                      href="/admin"
                      label="Admin"
                      icon={Icon.Settings}
                      current={isActive("/admin")}
                      onClick={() => setOpen(false)}
                    />
                  ) : (
                    <button
                      onClick={() => { setOpen(false); handleAdminClick() }}
                      className="group flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-white/85 transition hover:bg-white/10 hover:text-white"
                      aria-label="Go to Admin (owner login required)"
                    >
                      <Icon.Settings className="h-5 w-5 text-white/80 group-hover:text-white" />
                      <span className="font-medium">Admin (Owner)</span>
                    </button>
                  )}
                  {manage.map((n) => (
                    <NavLink
                      key={n.href}
                      href={n.href}
                      label={n.label}
                      icon={n.icon}
                      current={isActive(n.href)}
                      onClick={() => setOpen(false)}
                    />
                  ))}
                </nav>

                <div className="mt-auto">
                  <button
                    onClick={() => { setOpen(false); logout() }}
                    className="group flex w-full items-center justify-center gap-2 rounded-lg border border-white/20 px-3 py-2 text-sm text-white/90 transition hover:bg-white/10 hover:text-white"
                    title="Log out"
                  >
                    <Icon.Logout className="h-5 w-5 text-white/80 group-hover:text-white" aria-hidden />
                    <span className="font-medium">Log out</span>
                  </button>
                </div>
              </aside>
            </>
          )}

          {/* --------- MAIN --------- */}
          <main id="main" className="p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full">
            {children}
          </main>
        </div>
      </body>
    </html>
  )
}
