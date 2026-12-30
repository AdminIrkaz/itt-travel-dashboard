import { canManageReports } from "@/lib/import-access";
import { saveError } from "@/lib/save-error";
import { creditFor } from "@/lib/credit";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/auth";
import { toClient, parseSeasonTrip } from "@/lib/departures";
import {departureWindow} from "@/lib/departures";
import { writeAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const rows = await prisma.departure.findMany({
    where: { departureDate:departureWindow, deletedAt: null },
    orderBy: { departureDate: "asc" },
  });
  return NextResponse.json(rows.map(toClient));
}

export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  let data, body;
  try {
    body = await req.json();
    data = parseSeasonTrip(body);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
  let creditEmail;
  try {
    creditEmail = creditFor(data, null, body.creditEmail, user.email, canManageReports(user.email));
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
  try {
    const row = await prisma.$transaction(async tx => {
      const row = await tx.departure.create({ data });
      await writeAudit(tx, { creditEmail, room: body.roomType, actorEmail: user.email, action: "ADDED", row, message: "New trip added" });
      return row;
    });
    return NextResponse.json(toClient(row), { status: 201 });
  } catch (err) {
    const { error, status } = saveError(err);
    console.error("Departure save", error);
    return NextResponse.json({ error }, { status });
  }
}
