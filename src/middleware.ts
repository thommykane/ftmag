import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

function isAccountingPath(pathname: string): boolean {
  return pathname === "/admin/accounting" || pathname.startsWith("/admin/accounting/") || pathname.startsWith("/api/admin/accounting");
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (!isAccountingPath(pathname)) return NextResponse.next();

  const hasSession = Boolean(request.cookies.get("ftmag_session")?.value);
  if (!hasSession) {
    return new NextResponse("Not found", {
      status: 404,
      headers: {
        "X-Robots-Tag": "noindex, nofollow, noarchive",
        "Cache-Control": "no-store",
      },
    });
  }

  const res = NextResponse.next();
  res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  res.headers.set("Cache-Control", "no-store");
  return res;
}

export const config = {
  matcher: ["/admin/accounting", "/admin/accounting/:path*", "/api/admin/accounting/:path*"],
};
