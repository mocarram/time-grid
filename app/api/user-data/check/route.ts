import { authConfigured } from "@infra/auth/config";
import { rateLimit } from "@infra/http/guard";
import { logger } from "@infra/logger/index";
import { getRedis } from "@infra/redis/client";
import { createUserDataRepo } from "@infra/redis/user-data-repo";
import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
// A sync request takes well under a second; never let one run up the bill.
export const maxDuration = 10;

const log = logger.scoped("api.user-data.check");

const json = (body: unknown, status = 200, headers?: HeadersInit) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });

export async function GET() {
  if (!authConfigured()) return json({ error: "sync_unavailable" }, 503);
  const { getUser, isAuthenticated } = getKindeServerSession();
  if (!(await isAuthenticated())) return json({ error: "unauthorized" }, 401);
  const user = await getUser();
  if (!user?.id) return json({ error: "unauthorized" }, 401);
  const limited = await rateLimit(getRedis(), `user-data:check:${user.id}`, 30, 60);
  if (!limited.ok) return json({ error: "rate_limited" }, 429, { "Retry-After": String(limited.retryAfter) });

  try {
    const data = await createUserDataRepo(getRedis()).get(user.id);
    return json({
      hasData: data !== null,
      lastSynced: data?.updatedAt ?? null,
      revision: data?.revision ?? null,
    });
  } catch (e) {
    log.error("check failed", { error: String(e) });
    return json({ error: "internal" }, 500);
  }
}
