// src/app/api/admin/use-portal-key/route.ts
import { NextResponse } from "next/server";
import { cookies, headers } from "next/headers";
import { db } from "@/lib/prisma";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const key = url.searchParams.get("key")?.trim();
  if (!key) return NextResponse.json({ error: "Missing key" }, { status: 400 });

  const biz = await db.business.findUnique({
    where: { ownerPortalKey: key },
    select: { id: true, ownerId: true },
  });
  if (!biz) return NextResponse.json({ error: "Invalid or expired link" }, { status: 404 });

  const jar = await cookies();
  const in30Days = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30);
  jar.set("sessionBusinessId", biz.id, { httpOnly: true, sameSite: "lax", expires: in30Days, path: "/" });
  jar.set("sessionUserId", biz.ownerId, { httpOnly: true, sameSite: "lax", expires: in30Days, path: "/" });
  jar.set("sessionRole", "OWNER", { httpOnly: true, sameSite: "lax", expires: in30Days, path: "/" });

  const h = await headers();
  const proto = h.get("x-forwarded-proto") || "http";
  const host = h.get("host") || "localhost:3000";
  return NextResponse.redirect(`${proto}://${host}/admin`, { status: 303 });
}
