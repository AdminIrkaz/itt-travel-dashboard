import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (process.env.VERCEL_ENV === "preview" && process.env.VERCEL_GIT_COMMIT_REF === "feature/seat-preview") {
    if (path === "/seat-preview" || path === "/irkaz-logo.png") return NextResponse.next();
    if (request.method !== "GET" || path.startsWith("/api/")) return new NextResponse(null, {status: 404});
    return NextResponse.redirect(new URL("/seat-preview",request.url));
  }
  if (path === "/seat-preview") return new NextResponse(null, {status: 404});
  return updateSession(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
