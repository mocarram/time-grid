import { authConfigured } from "@infra/auth/config";
import { withAuth } from "@kinde-oss/kinde-auth-nextjs/middleware";
import { type NextRequest, NextResponse } from "next/server";

export default function proxy(req: NextRequest) {
  // Without sign-in settings the sync routes answer 503 themselves.
  if (!authConfigured()) return NextResponse.next();
  return withAuth(req);
}

export const config = {
  matcher: ["/api/user-data/:path*"],
};
