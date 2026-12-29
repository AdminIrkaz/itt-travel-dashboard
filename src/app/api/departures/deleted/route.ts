import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/auth";
import { toDeletedClient, RECOVERY_WINDOW_MS } from "@/lib/departures";
import {departureWindow} from "@/lib/departures";
import { writeAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

// Preserve archived 2026 records. Only expired 2027 deletions are purged
// with a PURGED audit entry before the remaining deleted trips are returned.
export async function GET() {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const cutoff = new Date(Date.now() - RECOVERY_WINDOW_MS);
  const expired = await prisma.departure.findMany({
    where: { departureDate:{...departureWindow,gte:new Date("2027-01-01")}, deletedAt: { not: null, lt: cutoff } },
  });
  for (const row of expired) {
    await writeAudit(prisma, {
      actorEmail: "system", action: "PURGED", row,
      message: "Recovery period expired after 72 hours",
    });
    await prisma.departure.delete({ where: { id: row.id } });
  }

  const rows = await prisma.departure.findMany({
    where: { departureDate:departureWindow, deletedAt: { gte: cutoff } },
    orderBy: { deletedAt: "asc" },
  });
  return NextResponse.json(rows.map(toDeletedClient));
}
