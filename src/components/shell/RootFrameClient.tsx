// src/components/shell/RootFrameClient.tsx
"use client";

import "./globals.css";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { SVGProps } from "react"; // ✅ bring in SVGProps type

/* ---------- inline icons (no extra deps) ---------- */
type IconProps = SVGProps<SVGSVGElement>; // ✅ use SVGProps without React namespace

const Icon = {
  Brand: (p: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...p}>
      <rect x="3" y="3" width="8" height="8" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <rect x="13" y="13" width="8" height="8" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M13 7h4a2 2 0 0 1 2 2v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  ),
  // ... keep the rest of your icons unchanged ...
};

function NavLink({
  href,
  label,
  icon: Ico,
  current,
  onClick,
}: {
  href: string;
  label: string;
  icon: (p: IconProps) => JSX.Element;
  current: boolean;
  onClick?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={current ? "page" : undefined}
      className={`group flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition
      ${current ? "bg-white/90 text-slate-900 shadow" : "text-white/85 hover:bg-white/10 hover:text-white"}`}
    >
      <Ico className={`h-5 w-5 ${current ? "text-indigo-600" : "text-white/80 group-hover:text-white"}`} />
      <span className="font-medium">{label}</span>
    </Link>
  );
}

export default function RootFrameClient({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const noSidebarRoutes = ["/signup", "/login"];
  const hideSidebar = noSidebarRoutes.includes(pathname);

  useEffect(() => {
    document.title = "StoreSync";
  }, []);

  const [open, setOpen] = useState(false);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (open && closeBtnRef.current) closeBtnRef.current.focus();
    const onEsc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [open]);

  const [role, setRole] = useState<string | null>(null);
  const [bizId, setBizId] = useState<string | null>(null);
  useEffect(() => {
    const cookieMap = Object.fromEntries(
      document.cookie.split("; ").map((c) => {
        const [k, ...rest] = c.split("=");
        return [decodeURIComponent(k), decodeURIComponent(rest.join("="))];
      }),
    );
    setRole(cookieMap["sessionRole"] || null);
    setBizId(cookieMap["sessionBusinessId"] || null);
  }, []);

  const isOwner = role === "OWNER";

  const handleAdminClick = (e?: React.MouseEvent) => {
    e?.preventDefault?.();
    if (isOwner) {
      window.location.assign("/admin");
    } else {
      const next = encodeURIComponent("/admin");
      window.location.assign(`/signup?mode=LOGIN&role=OWNER&next=${next}`);
    }
  };

  const primary = [
    { href: "/dashboard", label: "Dashboard", icon: Icon.Brand },
    { href: "/pos", label: "POS", icon: Icon.Brand },
    { href: "/items", label: "Products & Services", icon: Icon.Brand },
    { href: "/customers", label: "Customers", icon: Icon.Brand },
    { href: "/appointments", label: "Appointments", icon: Icon.Brand },
  ];
  const manage = [
    { type: "admin" as const },
    { href: "/reports", label: "Reports", icon: Icon.Brand },
    { href: "/settings", label: "Settings", icon: Icon.Brand },
  ];

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");

  const SkipLink = () => (
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[100] focus:rounded-md focus:bg-black focus:px-3 focus:py-2 focus:text-white"
    >
      Skip to main content
    </a>
  );

  if (hideSidebar) {
    return (
      <html lang="en">
        <body className="min-h-screen">
          <SkipLink />
          <main id="main">{children}</main>
        </body>
      </html>
    );
  }

  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50">
        <SkipLink />
        {/* Keep your header/sidebar UI here as before */}
        <main id="main" className="p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </body>
    </html>
  );
}
