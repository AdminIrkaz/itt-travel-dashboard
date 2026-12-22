import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { access } from "@/lib/access";
import { RECOVERY_WINDOW_MS } from "@/lib/departures";
import { writeAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await access(req.headers.get("x-branch"));
  if (!user) return NextResponse.json({ error: "Branch access denied" }, { status: 403 });
  if(user.role==="STAFF")return NextResponse.json({error:"Manager access required"},{status:403});
  const id = parseInt((await params).id, 10);
  if (!Number.isFinite(id)) return NextResponse.json({ error: "Bad id" }, { status: 400 });

  const existing = await prisma.departure.findUnique({ where: { id, branch:user.branch } });
  if (!existing || !existing.deletedAt) {
    return NextResponse.json({ error: "Not found in Deleted Trips" }, { status: 404 });
  }
  if (Date.now() - new Date(existing.deletedAt).getTime() > RECOVERY_WINDOW_MS) {
    return NextResponse.json({ error: "Recovery window has expired" }, { status: 410 });
  }
  await prisma.$transaction(async tx=>{
    const row = await tx.departure.update({
      where: { id, branch:user.branch, updatedAt:existing.updatedAt },
      data: { deletedAt: null, deletedBy: null },
    });
    await writeAudit(tx, {
      actorEmail: user.email, action: "RESTORED", row,
      message: "Restored before the 72-hour purge deadline",
    });
  });
  return NextResponse.json({ ok: true });
}
