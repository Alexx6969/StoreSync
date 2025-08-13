import { NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import { db } from "@/lib/prisma"

// Simple helper to make a cookie string
function makeCookie(name: string, value: string, maxAgeSeconds: number) {
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}`
}

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json() as { email?: string; password?: string }

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 })
    }

    const user = await db.user.findUnique({
      where: { email },
      include: { ownedBusiness: true, business: true },
    })

    if (!user) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 })
    }

    const ok = await bcrypt.compare(password, user.password)
    if (!ok) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 })
    }

    // Create a super simple session cookie (MVP). In production, use real auth (NextAuth/JWT).
    const res = NextResponse.json({
      message: "Login successful",
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        ownedBusiness: user.ownedBusiness ? { id: user.ownedBusiness.id, name: user.ownedBusiness.name } : null,
        business: user.business ? { id: user.business.id, name: user.business.name } : null,
      },
    })

    // Store minimal session info (userId + role). 7-day expiration.
    res.headers.append("Set-Cookie", makeCookie("sessionUserId", user.id, 60 * 60 * 24 * 7))
    res.headers.append("Set-Cookie", makeCookie("sessionRole", user.role, 60 * 60 * 24 * 7))

    // If owner, also store their business id for convenience
    if (user.ownedBusiness?.id) {
      res.headers.append("Set-Cookie", makeCookie("sessionBusinessId", user.ownedBusiness.id, 60 * 60 * 24 * 7))
    } else if (user.business?.id) {
      res.headers.append("Set-Cookie", makeCookie("sessionBusinessId", user.business.id, 60 * 60 * 24 * 7))
    }

    return res
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: "Server error" }, { status: 500 })
  }
}
