import { canManageReports } from "@/lib/import-access";
import { saveError } from "@/lib/save-error";
import { creditFor } from "@/lib/credit";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/auth";
import { toClient, parseSeasonTrip, describeChanges } from "@/lib/departures";
import {departureWindow} from "@/lib/departures";
import { writeAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

function parseId(v: string) {
  const id = parseInt(v, 10);
  return Number.isFinite(id) ? id : null;
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const id = parseId((await params).id);
  if (id === null) return NextResponse.json({ error: "Bad id" }, { status: 400 });

  let data, body;
  try {
    body = await req.json();
    data = parseSeasonTrip(body);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
  try {
    const existing = await prisma.departure.findUnique({ where: { id, departureDate:departureWindow } });
    if (!existing || existing.deletedAt) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    const message = describeChanges(
      existing as unknown as Record<string, unknown>,
      data as unknown as Record<string, unknown>
    );
    let creditEmail;
    try {
      creditEmail = creditFor(data, existing, body.creditEmail, user.email, canManageReports(user.email));
    } catch (e) {
      return NextResponse.json({ error: (e as Error).message }, { status: 400 });
    }
    const row = await prisma.$transaction(async tx => {
      const row = await tx.departure.update({ where: { id, updatedAt: existing.updatedAt, deletedAt: null }, data });
      await writeAudit(tx, { creditEmail, room: body.roomType, previous: existing, actorEmail: user.email, action: "UPDATED", row, message });
      return row;
    });
    return NextResponse.json(toClient(row));
  } catch (err) {
    const { error, status } = saveError(err);
    console.error("Departure save", error);
    return NextResponse.json({ error }, { status });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const id = parseId((await params).id);
  if (id === null) return NextResponse.json({ error: "Bad id" }, { status: 400 });

  const existing = await prisma.departure.findUnique({ where: { id, departureDate:departureWindow } });
  if (!existing || existing.deletedAt) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const row = await prisma.departure.update({
    where: { id },
    data: { deletedAt: new Date(), deletedBy: user.email },
  });
  await writeAudit(prisma, {
    actorEmail: user.email, action: "REMOVED", row,
    message: "Moved to Deleted Trips; excluded from totals and reports",
  });
  return NextResponse.json({ ok: true });
}
