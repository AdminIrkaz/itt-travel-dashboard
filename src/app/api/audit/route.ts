import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { access } from "@/lib/access";
import { toAuditClient } from "@/lib/audit";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await access(req.headers.get("x-branch"));
  if (!user) return NextResponse.json({ error: "Branch access denied" }, { status: 403 });
  const rows = await prisma.auditLog.findMany({ where:{branch:user.branch}, orderBy: { createdAt: "desc" }, take: 500 });
  return NextResponse.json(rows.map(toAuditClient));
}
