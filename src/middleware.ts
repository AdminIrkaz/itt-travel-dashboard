import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  if(request.nextUrl.pathname==="/api/webhooks/resend")return NextResponse.next();
  // This endpoint verifies the scheduler bearer token instead of a browser session.
  if(["/api/cron/manager-report","/api/cron/manager-report-1530"].includes(request.nextUrl.pathname))return NextResponse.next();
  if(process.env.VERCEL_ENV==="preview"&&process.env.VERCEL_GIT_COMMIT_REF==="feature/leads-import"){
    const path=request.nextUrl.pathname;
    if(request.method!=="GET"&&request.method!=="HEAD"||path.startsWith("/api/"))return new NextResponse(null,{status:404});
    if(path==="/reports"||path==="/irkaz-logo.png")return NextResponse.next();
    return NextResponse.redirect(new URL("/reports",request.url));
  }
  return updateSession(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
