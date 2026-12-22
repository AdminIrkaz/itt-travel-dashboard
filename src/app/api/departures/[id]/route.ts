import { saveError } from "@/lib/save-error";
import { creditFor } from "@/lib/credit";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { access, roster } from "@/lib/access";
import { toClient, parseBody, describeChanges } from "@/lib/departures";
import { writeAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

function parseId(v: string) {
  const id = parseInt(v, 10);
  return Number.isFinite(id) ? id : null;
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await access(req.headers.get("x-branch"));
  if (!user) return NextResponse.json({ error: "Branch access denied" }, { status: 403 });
  const id = parseId((await params).id);
  if (id === null) return NextResponse.json({ error: "Bad id" }, { status: 400 });

  let data, body;
  try {
    body = await req.json();
    data = parseBody(body);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
  try {
    const existing = await prisma.departure.findUnique({ where: { id, branch:user.branch } });
    if (!existing || existing.deletedAt) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    const message = describeChanges(
      existing as unknown as Record<string, unknown>,
      data as unknown as Record<string, unknown>
    );
    let creditEmail;
    try {
      creditEmail = creditFor(data, existing, body.creditEmail, user.email, await roster(user));
    } catch (e) {
      return NextResponse.json({ error: (e as Error).message }, { status: 400 });
    }
    const row = await prisma.$transaction(async tx => {
      const row = await tx.departure.update({ where: { id, branch:user.branch, updatedAt: existing.updatedAt, deletedAt: null }, data });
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

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await access(req.headers.get("x-branch"));
  if (!user) return NextResponse.json({ error: "Branch access denied" }, { status: 403 });
  if(user.role==="STAFF")return NextResponse.json({error:"Manager access required"},{status:403});
  const id = parseId((await params).id);
  if (id === null) return NextResponse.json({ error: "Bad id" }, { status: 400 });

  const existing = await prisma.departure.findUnique({ where: { id, branch:user.branch } });
  if (!existing || existing.deletedAt) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  await prisma.$transaction(async tx=>{
    const row = await tx.departure.update({
      where: { id, branch:user.branch, updatedAt:existing.updatedAt },
      data: { deletedAt: new Date(), deletedBy: user.email },
    });
    await writeAudit(tx, {
      actorEmail: user.email, action: "REMOVED", row,
      message: "Moved to Deleted Trips; excluded from totals and reports",
    });
  });
  return NextResponse.json({ ok: true });
}
