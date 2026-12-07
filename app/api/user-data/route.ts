import { authConfigured } from "@infra/auth/config";
import { isSameOrigin, rateLimit, readJson } from "@infra/http/guard";
import { logger } from "@infra/logger/index";
import { getRedis } from "@infra/redis/client";
import { createUserDataRepo } from "@infra/redis/user-data-repo";
import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { SyncPostBodySchema } from "@schemas/sync";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
// A sync request takes well under a second; never let one run up the bill.
export const maxDuration = 10;

const log = logger.scoped("api.user-data");

const MAX_BODY_BYTES = 1_000_000;
/**
 * Requests per user per minute. Saves are debounced to one per 2 s per tab;
 * loads happen only when the user asks, and a load can be up to 1 MB.
 */
const LIMITS = { GET: 20, POST: 60, DELETE: 5 } as const;

const json = (body: unknown, status = 200, headers?: HeadersInit) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });

async function guard(request: Request, method: keyof typeof LIMITS): Promise<{ ok: true; userId: string } | { ok: false; response: Response }> {
  if (method !== "GET" && !isSameOrigin(request)) return { ok: false, response: json({ error: "forbidden" }, 403) };
  if (!authConfigured()) return { ok: false, response: json({ error: "sync_unavailable" }, 503) };
  const { getUser, isAuthenticated } = getKindeServerSession();
  if (!(await isAuthenticated())) return { ok: false, response: json({ error: "unauthorized" }, 401) };
  const user = await getUser();
  if (!user?.id) return { ok: false, response: json({ error: "unauthorized" }, 401) };
  const limited = await rateLimit(getRedis(), `user-data:${method}:${user.id}`, LIMITS[method], 60);
  if (!limited.ok) return { ok: false, response: json({ error: "rate_limited" }, 429, { "Retry-After": String(limited.retryAfter) }) };
  return { ok: true, userId: user.id };
}

export async function GET(request: Request) {
  const auth = await guard(request, "GET");
  if (!auth.ok) return auth.response;
  try {
    const data = await createUserDataRepo(getRedis()).get(auth.userId);
    return json({ success: true, data });
  } catch (e) {
    log.error("get failed", { error: String(e) });
    return json({ error: "internal" }, 500);
  }
}

export async function POST(request: Request) {
  const auth = await guard(request, "POST");
  if (!auth.ok) return auth.response;
  const body = await readJson(request, MAX_BODY_BYTES);
  if (!body.ok) return json({ error: body.error }, body.status);
  const parsed = SyncPostBodySchema.safeParse(body.value);
  if (!parsed.success) {
    return json({ error: "invalid_body", issues: parsed.error.issues.slice(0, 10).map((i) => i.message) }, 400);
  }
  try {
    const result = await createUserDataRepo(getRedis()).save({
      userId: auth.userId,
      workspaces: parsed.data.workspaces,
      activeWorkspaceId: parsed.data.activeWorkspaceId,
      expectedRevision: parsed.data.expectedRevision,
    });
    if (result.kind === "unavailable") return json({ error: "service_unavailable" }, 503);
    if (result.kind === "conflict") return json({ success: false, error: "revision_conflict", server: result.server }, 409);
    return json({ success: true, revision: result.data.revision, updatedAt: result.data.updatedAt });
  } catch (e) {
    log.error("post failed", { error: String(e) });
    return json({ error: "internal" }, 500);
  }
}

export async function DELETE(request: Request) {
  const auth = await guard(request, "DELETE");
  if (!auth.ok) return auth.response;
  try {
    await createUserDataRepo(getRedis()).delete(auth.userId);
    return json({ success: true });
  } catch (e) {
    log.error("delete failed", { error: String(e) });
    return json({ error: "internal" }, 500);
  }
}
