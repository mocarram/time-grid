// Export and import of workspaces as a versioned JSON file. Pure: the UI reads
// and writes the file.

import { LIMITS } from "@config/index";
import {
  type BackupFile,
  BackupFileSchema,
  type BackupWorkspace,
} from "@schemas/backup";
import type { ImportableTimezone, TimezoneData } from "@schemas/timezone";
import type { Workspace, WorkspaceState } from "@schemas/workspace";

import {
  addTimezoneToWorkspace,
  buildTimezoneData,
  createWorkspace,
  type Result,
  setReferenceTimezone,
} from "../workspace/operations";

const toImportable = (t: TimezoneData): ImportableTimezone => ({
  city: t.city,
  country: t.country,
  timezone: t.timezone,
  kind: t.kind,
  ...(t.abbreviation ? { abbreviation: t.abbreviation } : {}),
  ...(t.region ? { region: t.region } : {}),
  ...(t.label ? { label: t.label } : {}),
  ...(t.workStart !== undefined ? { workStart: t.workStart } : {}),
  ...(t.workEnd !== undefined ? { workEnd: t.workEnd } : {}),
  ...(t.workDays ? { workDays: t.workDays } : {}),
});

export function exportBackup(
  state: WorkspaceState,
  now: Date = new Date()
): BackupFile {
  return {
    app: "TimeGrid",
    kind: "workspaces",
    v: 1,
    exportedAt: now.toISOString(),
    workspaces: state.workspaces.map((w): BackupWorkspace => ({
      name: w.name,
      ...(w.description ? { description: w.description } : {}),
      color: w.color,
      icon: w.icon,
      ...(w.referenceTimezone
        ? { reference: toImportable(w.referenceTimezone) }
        : {}),
      timezones: w.timezones.map(toImportable),
    })),
  };
}

export const backupFileName = (now: Date = new Date()) =>
  `timegrid-workspaces-${now.toISOString().slice(0, 10)}.json`;

export interface ImportSummary {
  state: WorkspaceState;
  added: number;
  /** Workspaces left out because the limit was reached. */
  skipped: number;
}

/**
 * Validates a parsed file and appends its workspaces as new ones (fresh ids,
 * offsets rebuilt, duplicate zones dropped, names that clash marked
 * "(imported)"). The active workspace does not change.
 */
export function importBackup(
  state: WorkspaceState,
  data: unknown
): Result<ImportSummary> {
  const parsed = BackupFileSchema.safeParse(data);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return {
      ok: false,
      error: "invalid_file",
      message: issue
        ? `${issue.path.join(".") || "file"}: ${issue.message}`
        : undefined,
    };
  }
  const room = Math.max(
    0,
    LIMITS.workspacesPerUserMax - state.workspaces.length
  );
  const incoming = parsed.data.workspaces.slice(0, room);
  const names = new Set(state.workspaces.map(w => w.name.toLowerCase()));
  const added: Workspace[] = [];
  for (const b of incoming) {
    let name = b.name;
    if (names.has(name.toLowerCase()))
      name = `${name.slice(0, LIMITS.workspaceNameMax - 11)} (imported)`;
    names.add(name.toLowerCase());
    let ws = createWorkspace({
      name,
      description: b.description,
      color: b.color,
      icon: b.icon,
    });
    if (b.reference) {
      const r = setReferenceTimezone(ws, buildTimezoneData(b.reference));
      if (r.ok) ws = r.value;
    }
    for (const t of b.timezones) {
      const r = addTimezoneToWorkspace(ws, buildTimezoneData(t));
      if (r.ok) ws = r.value;
    }
    added.push(ws);
  }
  return {
    ok: true,
    value: {
      state: { ...state, workspaces: [...state.workspaces, ...added] },
      added: added.length,
      skipped: parsed.data.workspaces.length - incoming.length,
    },
  };
}
