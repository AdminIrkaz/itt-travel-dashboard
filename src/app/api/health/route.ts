import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Public, unauthenticated keepalive/health check.
// Runs a trivial query so a scheduled ping keeps the Supabase DB from auto-pausing
// and keeps a Singapore serverless function warm (fewer cold starts). No data exposed.
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const started = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    const check=process.env.VERCEL_GIT_COMMIT_REF==="staging" &&
      process.env.VERCEL_ENV!=="production" && new URL(req.url).searchParams.has("samples");
    const samplesReady=check?await prisma.departure.count({where:{
      status:"DUMMY", departureDate:{gte:new Date("2027-01-01"),lt:new Date("2028-01-01")},
      deletedAt:null,flight:{in:Array.from({length:12},(_,i)=>"DEMO-"+String(i+1).padStart(2,"0"))}
    }})===12:undefined;
    return NextResponse.json(
      { ok: true, db: "up", samplesReady, ms: Date.now() - started },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { ok: false, db: "down", ms: Date.now() - started },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
