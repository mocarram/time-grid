import { LIMITS } from "@config/index";
import { createDefaultWorkspace } from "@domain/workspace/operations";
import { SyncPostBodySchema } from "@schemas/sync";
import { IsoDateTime } from "@schemas/text";

const body = (workspaces: unknown[]) => ({ workspaces, activeWorkspaceId: null });

describe("sync body limits", () => {
  it("accepts the app's own data", () => {
    expect(SyncPostBodySchema.safeParse(body([createDefaultWorkspace()])).success).toBe(true);
  });

  it(`refuses more than ${LIMITS.workspacesPerUserMax} workspaces (limit)`, () => {
    const many = Array.from({ length: LIMITS.workspacesPerUserMax + 1 }, () => createDefaultWorkspace());
    expect(SyncPostBodySchema.safeParse(body(many)).success).toBe(false);
  });

  it("refuses a timezone id longer than 128 characters (oversize)", () => {
    const ws = createDefaultWorkspace();
    const zone = ws.timezones[0] ?? ws.referenceTimezone;
    const padded = { ...ws, timezones: [{ ...zone, id: "x".repeat(129) }] };
    expect(SyncPostBodySchema.safeParse(body([padded])).success).toBe(false);
  });

  it("refuses a date padded with digits (oversize)", () => {
    expect(IsoDateTime.safeParse("2026-12-07T10:00:00.123Z").success).toBe(true);
    expect(IsoDateTime.safeParse(`2026-12-07T10:00:00.${"1".repeat(1000)}Z`).success).toBe(false);
  });
});
