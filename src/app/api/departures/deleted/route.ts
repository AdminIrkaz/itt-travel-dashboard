import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { access } from "@/lib/access";
import { toDeletedClient, RECOVERY_WINDOW_MS } from "@/lib/departures";
import { writeAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

// Enforce the 72-hour recovery deadline server-side: anything past it is purged (hard-deleted)
// with a PURGED audit entry before the remaining deleted trips are returned.
export async function GET(req: Request) {
  const user = await access(req.headers.get("x-branch"));
  if (!user) return NextResponse.json({ error: "Branch access denied" }, { status: 403 });

  const cutoff = new Date(Date.now() - RECOVERY_WINDOW_MS);
  const expired = await prisma.departure.findMany({
    where: { branch:user.branch, deletedAt: { not: null, lt: cutoff } },
  });
  for (const row of expired) {
    await prisma.$transaction(async tx=>{
      const removed=await tx.departure.deleteMany({
        where:{id:row.id,branch:user.branch,deletedAt:row.deletedAt}
      });
      if(removed.count)await writeAudit(tx,{
        actorEmail:"system",action:"PURGED",row,
        message:"Recovery period expired after 72 hours"
      });
    });
  }

  const rows = await prisma.departure.findMany({
    where: { branch:user.branch, deletedAt: { not: null } },
    orderBy: { deletedAt: "asc" },
  });
  return NextResponse.json(rows.map(toDeletedClient));
}
