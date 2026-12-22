import { saveError } from "@/lib/save-error";
import { creditFor } from "@/lib/credit";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { access, roster } from "@/lib/access";
import { toClient, parseBody } from "@/lib/departures";
import { writeAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await access(req.headers.get("x-branch"));
  if (!user) return NextResponse.json({ error: "Branch access denied" }, { status: 403 });
  const rows = await prisma.departure.findMany({
    where: { branch:user.branch, deletedAt: null },
    orderBy: { departureDate: "asc" },
  });
  return NextResponse.json(rows.map(toClient));
}

export async function POST(req: Request) {
  const user = await access(req.headers.get("x-branch"));
  if (!user) return NextResponse.json({ error: "Branch access denied" }, { status: 403 });
  let data, body;
  try {
    body = await req.json();
    data = parseBody(body);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
  let creditEmail;
  try {
    creditEmail = creditFor(data, null, body.creditEmail, user.email, await roster(user));
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
  try {
    const row = await prisma.$transaction(async tx => {
      const row = await tx.departure.create({ data:{...data,branch:user.branch} });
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
