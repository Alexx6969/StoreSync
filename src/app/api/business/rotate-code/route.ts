import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { db } from "@/lib/prisma"
import { customAlphabet } from "nanoid"

// Short, friendly code (e.g., 10 chars A-Z0-9). Or use cuid() if you prefer.
const nano = customAlphabet("ABCDEFGHJKLMNPQRSTUVWXYZ23456789", 10)

export async function POST() {
  try {
    const cookieStore = await cookies()
    const userId = cookieStore.get("sessionUserId")?.value
    const role = cookieStore.get("sessionRole")?.value
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    if (role !== "OWNER") return NextResponse.json({ error: "Forbidden" }, { status: 403 })

    const biz = await db.business.findFirst({ where: { ownerId: userId } })
    if (!biz) return NextResponse.json({ error: "Business not found" }, { status: 404 })

    // Generate a fresh, unique code (retry on collision)
    let newCode = nano()
    // Ensure uniqueness
    // (low chance of collision; this is belt-and-suspenders)
    // rotate until unique or after a few tries
    for (let i = 0; i < 3; i++) {
      const exists = await db.business.findUnique({ where: { joinCode: newCode } })
      if (!exists) break
      newCode = nano()
    }

    const updated = await db.business.update({
      where: { id: biz.id },
      data: { joinCode: newCode },
      select: { joinCode: true },
    })

    return NextResponse.json(updated)
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: "Server error" }, { status: 500 })
  }
}
