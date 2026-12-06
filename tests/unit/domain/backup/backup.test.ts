import { LIMITS } from "@config/index";
import { exportBackup, importBackup } from "@domain/backup/backup";
import {
  addTimezoneToWorkspace,
  buildTimezoneData,
  createWorkspace,
  setReferenceTimezone,
} from "@domain/workspace/operations";
import type { Workspace, WorkspaceState } from "@schemas/workspace";
import { describe, expect, it } from "vitest";

function team(): Workspace {
  let w = createWorkspace({
    name: "Product team",
    color: "green",
    icon: "Briefcase",
  });
  const ref = setReferenceTimezone(
    w,
    buildTimezoneData({
      city: "Dhaka",
      country: "Bangladesh",
      timezone: "Asia/Dhaka",
    })
  );
  if (ref.ok) w = ref.value;
  for (const [city, country, timezone] of [
    ["London", "United Kingdom", "Europe/London"],
    ["PST", "US West Coast", "America/Los_Angeles"],
  ] as const) {
    const r = addTimezoneToWorkspace(
      w,
      buildTimezoneData({
        city,
        country,
        timezone,
        ...(city === "PST"
          ? { kind: "abbreviation", abbreviation: "PST", region: country }
          : {}),
      })
    );
    if (r.ok) w = r.value;
  }
  return w;
}

const state = (...workspaces: Workspace[]): WorkspaceState => ({
  workspaces,
  activeWorkspaceId: workspaces[0]?.id ?? null,
});

describe("backup", () => {
  it("round-trips workspaces with fresh ids, rebuilt offsets and the same zones", () => {
    const original = team();
    const file = JSON.parse(
      JSON.stringify(
        exportBackup(state(original), new Date("2026-12-06T00:00:00Z"))
      )
    );
    expect(file).toMatchObject({
      app: "TimeGrid",
      kind: "workspaces",
      v: 1,
      exportedAt: "2026-12-06T00:00:00.000Z",
    });
    expect(JSON.stringify(file)).not.toContain(original.id);

    const r = importBackup(state(), file);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const [ws] = r.value.state.workspaces;
    expect(ws!.id).not.toBe(original.id);
    expect(ws!.referenceTimezone?.city).toBe("Dhaka");
    expect(ws!.timezones.map(t => [t.city, t.kind])).toEqual([
      ["London", "city"],
      ["PST", "abbreviation"],
    ]);
    expect(r.value.added).toBe(1);
  });

  it("marks a clashing name as imported and keeps the active workspace", () => {
    const existing = team();
    const r = importBackup(state(existing), exportBackup(state(team())));
    expect(r.ok && r.value.state.workspaces.map(w => w.name)).toEqual([
      "Product team",
      "Product team (imported)",
    ]);
    expect(r.ok && r.value.state.activeWorkspaceId).toBe(existing.id);
  });

  it("rejects files that are not TimeGrid backups (invalid)", () => {
    for (const bad of [
      null,
      "text",
      [],
      {},
      {
        app: "Other",
        kind: "workspaces",
        v: 1,
        exportedAt: "2026-01-01T00:00:00Z",
        workspaces: [],
      },
    ]) {
      expect(importBackup(state(), bad)).toMatchObject({
        ok: false,
        error: "invalid_file",
      });
    }
  });

  it("rejects unknown keys, bad zones and oversize names (tamper)", () => {
    const file = exportBackup(state(team()));
    const withKey = {
      ...file,
      workspaces: [{ ...file.workspaces[0]!, extra: 1 }],
    };
    expect(importBackup(state(), withKey).ok).toBe(false);
    const badZone = {
      ...file,
      workspaces: [
        {
          ...file.workspaces[0]!,
          timezones: [{ city: "X", country: "Y", timezone: "Mars/Base" }],
        },
      ],
    };
    expect(importBackup(state(), badZone).ok).toBe(false);
    const longName = {
      ...file,
      workspaces: [
        {
          ...file.workspaces[0]!,
          name: "x".repeat(LIMITS.workspaceNameMax + 1),
        },
      ],
    };
    expect(importBackup(state(), longName).ok).toBe(false);
    const proto = JSON.parse(
      `{"app":"TimeGrid","kind":"workspaces","v":1,"exportedAt":"2026-01-01T00:00:00Z","workspaces":[],"__proto__":{"polluted":true}}`
    );
    expect(importBackup(state(), proto).ok).toBe(false);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it("stops at the workspace limit and reports what it skipped (limit)", () => {
    const full = state(
      ...Array.from({ length: LIMITS.workspacesPerUserMax - 1 }, (_, i) =>
        createWorkspace({ name: `W${i}`, color: "blue", icon: "Users" })
      )
    );
    const file = exportBackup(
      state(
        team(),
        createWorkspace({ name: "Other", color: "red", icon: "Star" })
      )
    );
    const r = importBackup(full, file);
    expect(r.ok && [r.value.added, r.value.skipped]).toEqual([1, 1]);
  });
});
