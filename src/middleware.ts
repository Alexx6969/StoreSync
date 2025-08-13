import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl

  // Public endpoints
  const publicPaths = ["/signup", "/login", "/api/auth/signup", "/api/auth/login"]
  if (publicPaths.some((p) => pathname.startsWith(p))) {
    return NextResponse.next()
  }

  const userId = req.cookies.get("sessionUserId")?.value || ""
  const role = req.cookies.get("sessionRole")?.value || ""

  // Require auth for everything else
  if (!userId) {
    return NextResponse.redirect(new URL("/signup", req.url))
  }

  // Owner-only gate for /admin
  if (pathname.startsWith("/admin") && role !== "OWNER") {
    return NextResponse.redirect(new URL("/dashboard", req.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ["/((?!_next|favicon.ico).*)"],
}
