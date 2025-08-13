import { NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import { db } from "@/lib/prisma"

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { email, password, name, role, businessName, businessCode, businessId } = body

    if (!email || !password || !name || !role) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const exists = await db.user.findUnique({ where: { email } })
    if (exists) return NextResponse.json({ error: "User already exists" }, { status: 400 })

    const hashed = await bcrypt.hash(password, 10)

    if (role === "OWNER") {
      const user = await db.user.create({
        data: {
          email,
          password: hashed,
          name,
          role: "OWNER",
          ownedBusiness: {
            create: {
              name: businessName || "My Business",
              // joinCode auto-created by prisma default(cuid())
            },
          },
        },
        include: { ownedBusiness: true },
      })
      return NextResponse.json({ user }, { status: 201 })
    }

    if (role === "EMPLOYEE") {
      // Accept either legacy businessId or the new businessCode (joinCode)
      const business =
        (businessCode &&
          (await db.business.findUnique({ where: { joinCode: businessCode } }))) ||
        (businessId && (await db.business.findUnique({ where: { id: businessId } })))

      if (!business) {
        return NextResponse.json({ error: "Business code is invalid" }, { status: 404 })
      }

      const user = await db.user.create({
        data: {
          email,
          password: hashed,
          name,
          role: "EMPLOYEE",
          businessId: business.id,
        },
      })
      return NextResponse.json({ user }, { status: 201 })
    }

    return NextResponse.json({ error: "Invalid role" }, { status: 400 })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
