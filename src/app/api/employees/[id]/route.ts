import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { db } from "@/lib/prisma"

type Params = { params: { id: string } }

export async function DELETE(_req: Request, { params }: Params) {
  try {
    const cookieStore = await cookies()
    const userId = cookieStore.get("sessionUserId")?.value
    const role = cookieStore.get("sessionRole")?.value
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    if (role !== "OWNER") return NextResponse.json({ error: "Forbidden" }, { status: 403 })

    // Ensure the employee belongs to this owner's business
    const ownerBiz = await db.business.findFirst({ where: { ownerId: userId }, select: { id: true } })
    if (!ownerBiz) return NextResponse.json({ error: "Business not found" }, { status: 404 })

    const employee = await db.user.findUnique({ where: { id: params.id } })
    if (!employee || employee.role !== "EMPLOYEE" || employee.businessId !== ownerBiz.id) {
      return NextResponse.json({ error: "Employee not found in your business" }, { status: 404 })
    }

    // Either delete the user or just detach them from the business.
    // MVP: delete the employee account.
    await db.user.delete({ where: { id: params.id } })

    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: "Server error" }, { status: 500 })
  }
}
