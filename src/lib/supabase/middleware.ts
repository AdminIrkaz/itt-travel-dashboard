import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Refreshes the Supabase auth session cookie on every request and gates the app.
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const supabaseKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY;

  // Fail closed without crashing: with no Supabase config nobody can be
  // authenticated, so only login/public assets/API are reachable.
  if (!supabaseUrl || !supabaseKey) {
    const p = request.nextUrl.pathname;
    const open =
      p.startsWith("/login") ||
      p.startsWith("/auth") ||
      p.startsWith("/api") ||
      p.startsWith("/_next") ||
      p === "/favicon.ico" ||
      p === "/manifest.webmanifest" ||
      p === "/sw.js" ||
      p.startsWith("/dashboard.js") ||
      /\.(?:svg|png|jpg|jpeg|gif|webp|ico)$/.test(p);
    if (open) return response;
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  const supabase = createServerClient(
    supabaseUrl,
    supabaseKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options?: object }[]) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  const isAuthRoute = path.startsWith("/login") || path.startsWith("/auth");
  const isApi = path.startsWith("/api");
  const isPublicAsset =
    path.startsWith("/_next") ||
    path === "/favicon.ico" ||
    path.startsWith("/dashboard.js") ||
    path === "/manifest.webmanifest" ||
    path === "/sw.js" ||
    /\.(?:svg|png|jpg|jpeg|gif|webp|ico)$/.test(path);

  // Not signed in and trying to reach a page -> send to login.
  // API routes are left to enforce their own auth (they return 401 JSON), so the
  // client's "session expired" handling works instead of following a redirect to HTML.
  if (!user && !isAuthRoute && !isPublicAsset && !isApi) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }
  // Already signed in and on the login page -> send to the dashboard.
  if (user && path.startsWith("/login")) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url);
  }

  return response;
}
