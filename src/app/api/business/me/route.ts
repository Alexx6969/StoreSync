import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { db } from "@/lib/prisma"

export async function GET() {
  try {
    const cookieStore = await cookies()
    const userId = cookieStore.get("sessionUserId")?.value
    const role = cookieStore.get("sessionRole")?.value

    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    if (role !== "OWNER") return NextResponse.json({ error: "Forbidden" }, { status: 403 })

    const biz = await db.business.findFirst({
      where: { ownerId: userId },
      include: {
        employees: {
          select: { id: true, name: true, email: true },
        },
      },
    })

    if (!biz) return NextResponse.json({ error: "Business not found" }, { status: 404 })
    return NextResponse.json(biz)
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: "Server error" }, { status: 500 })
  }
}
