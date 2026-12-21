import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Public, unauthenticated keepalive/health check.
// Runs a trivial query so a scheduled ping keeps the Supabase DB from auto-pausing
// and keeps a Singapore serverless function warm (fewer cold starts). No data exposed.
export const dynamic = "force-dynamic";

export async function GET() {
  const started = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json(
      { ok: true, db: "up", ms: Date.now() - started },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { ok: false, db: "down", ms: Date.now() - started },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
