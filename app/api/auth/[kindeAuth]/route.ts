import { authConfigured } from "@infra/auth/config";
import { handleAuth } from "@kinde-oss/kinde-auth-nextjs/server";
import { NextResponse } from "next/server";

// Made on first use: Kinde checks its settings when the handler is created,
// and the build loads this file even where sign-in is not set up.
let handler: ReturnType<typeof handleAuth> | undefined;

export async function GET(
  request: Request,
  context: { params: Promise<{ kindeAuth: string }> }
) {
  if (!authConfigured())
    return NextResponse.json(
      { error: "auth_unavailable" },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  handler ??= handleAuth();
  return handler(request, context);
}
