// The single source of truth for workspaces and their timezones, persisted
// via the storage adapter. UI consumes this through selector hooks.

import {
  addTimezoneToWorkspace as addTimezoneOp,
  addWorkspaceToState,
  buildTimezoneData,
  createDefaultWorkspace,
  createWorkspace,
  deleteWorkspaceFromState,
  ensureValidActiveWorkspace,
  insertTimezoneAt as insertTimezoneOp,
  removeTimezoneFromWorkspace as removeTimezoneOp,
  reorderTimezones as reorderTimezonesOp,
  setActiveWorkspaceInState,
  setReferenceTimezone as setReferenceOp,
  updateTimezoneDetails as updateDetailsOp,
  updateWorkspaceInState,
} from "@domain/workspace/operations";
import type { StorageAdapter } from "@infra/storage/local";
import type { TimezoneData, TimezoneDetails } from "@schemas/timezone";
import type {
  Workspace,
  WorkspaceCreateInput,
  WorkspaceState,
  WorkspaceUpdateInput,
} from "@schemas/workspace";
import {
  WorkspaceCreateInputSchema,
  WorkspaceUpdateInputSchema,
} from "@schemas/workspace";
import { create } from "zustand";
import { devtools } from "zustand/middleware";

export interface WorkspaceStoreState extends WorkspaceState {
  hydrated: boolean;
  /** The last change came from another tab (already saved there). */
  changedElsewhere: boolean;
  hydrate: () => void;
  // Workspace ops
  createWorkspace: (input: WorkspaceCreateInput) => string | null;
  updateWorkspace: (id: string, updates: WorkspaceUpdateInput) => boolean;
  deleteWorkspace: (id: string) => boolean;
  setActiveWorkspace: (id: string) => boolean;
  // Timezone ops within active workspace
  addTimezone: (timezone: TimezoneData) => boolean;
  removeTimezone: (timezoneId: string) => boolean;
  /** Name, working hours and days of a zone in the active workspace. */
  updateTimezoneDetails: (timezoneId: string, details: TimezoneDetails) => boolean;
  /** Undo a removal: the zone goes back where it was. */
  restoreTimezone: (timezone: TimezoneData, index: number) => boolean;
  reorderTimezones: (fromIndex: number, toIndex: number) => boolean;
  setReferenceTimezone: (timezone: TimezoneData) => boolean;
  // Bulk ops
  replaceState: (state: WorkspaceState) => void;
}

export interface CreateWorkspaceStoreOptions {
  storage: StorageAdapter;
  onError?: (error: string, message?: string) => void;
}

export function createWorkspaceStore(opts: CreateWorkspaceStoreOptions) {
  const { storage, onError } = opts;

  const persist = (state: WorkspaceState) => {
    const result = storage.save(state);
    if (!result.ok) onError?.(result.error ?? "save_failed");
  };

  const update = (
    state: WorkspaceStoreState,
    next: WorkspaceState,
  ): Partial<WorkspaceStoreState> => {
    persist(next);
    return { ...next, changedElsewhere: false };
  };

  return create<WorkspaceStoreState>()(
    devtools(
      (set, get) => ({
        workspaces: [],
        activeWorkspaceId: null,
        hydrated: false,
        changedElsewhere: false,

        hydrate: () => {
          if (get().hydrated) return;
          const loaded = storage.load();
          set({ ...loaded, hydrated: true }, false, "hydrate");
          // Another tab saved: take its state as it is. It is already stored,
          // so nothing is saved here, and cloud sync knows not to upload it
          // again. Without this, the next edit here would overwrite that tab.
          storage.subscribe((next) =>
            set({ ...next, changedElsewhere: true }, false, "changedInAnotherTab"),
          );
        },

        createWorkspace: (input) => {
          const validated = WorkspaceCreateInputSchema.safeParse(input);
          if (!validated.success) {
            const issue = validated.error.issues[0]?.message ?? "invalid_input";
            throw new RangeError(`createWorkspace: ${issue}`);
          }
          const ws = createWorkspace(validated.data);
          const next = addWorkspaceToState(get(), ws);
          if (!next.ok) {
            onError?.(next.error, next.message);
            return null;
          }
          set(update(get(), next.value), false, "createWorkspace");
          return ws.id;
        },

        updateWorkspace: (id, updates) => {
          const validated = WorkspaceUpdateInputSchema.safeParse(updates);
          if (!validated.success) {
            const issue = validated.error.issues[0]?.message ?? "invalid_input";
            throw new RangeError(`updateWorkspace: ${issue}`);
          }
          const next = updateWorkspaceInState(get(), id, validated.data);
          if (!next.ok) {
            onError?.(next.error, next.message);
            return false;
          }
          set(update(get(), next.value), false, "updateWorkspace");
          return true;
        },

        deleteWorkspace: (id) => {
          const next = deleteWorkspaceFromState(get(), id);
          if (!next.ok) {
            onError?.(next.error, next.message);
            return false;
          }
          set(update(get(), next.value), false, "deleteWorkspace");
          return true;
        },

        setActiveWorkspace: (id) => {
          const next = setActiveWorkspaceInState(get(), id);
          if (!next.ok) {
            onError?.(next.error, next.message);
            return false;
          }
          set(update(get(), next.value), false, "setActiveWorkspace");
          return true;
        },

        addTimezone: (timezone) =>
          updateActive(get, set, persist, onError, "addTimezone", (ws) =>
            addTimezoneOp(ws, timezone),
          ),

        removeTimezone: (timezoneId) =>
          updateActive(get, set, persist, onError, "removeTimezone", (ws) =>
            removeTimezoneOp(ws, timezoneId),
          ),

        updateTimezoneDetails: (timezoneId, details) =>
          updateActive(get, set, persist, onError, "updateTimezoneDetails", (ws) => updateDetailsOp(ws, timezoneId, details)),

        restoreTimezone: (timezone, index) =>
          updateActive(get, set, persist, onError, "restoreTimezone", (ws) => insertTimezoneOp(ws, timezone, index)),

        reorderTimezones: (fromIndex, toIndex) =>
          updateActive(get, set, persist, onError, "reorderTimezones", (ws) =>
            reorderTimezonesOp(ws, fromIndex, toIndex),
          ),

        setReferenceTimezone: (timezone) =>
          updateActive(get, set, persist, onError, "setReferenceTimezone", (ws) =>
            setReferenceOp(ws, timezone),
          ),

        replaceState: (state) => {
          const fixed = ensureValidActiveWorkspace(state);
          set({ ...fixed, changedElsewhere: false }, false, "replaceState");
          persist(fixed);
        },
      }),
      { name: "workspace-store", enabled: process.env.NODE_ENV !== "production" },
    ),
  );
}

function updateActive(
  get: () => WorkspaceStoreState,
  set: (
    partial: Partial<WorkspaceStoreState>,
    replace?: false,
    actionName?: string,
  ) => void,
  persist: (state: WorkspaceState) => void,
  onError: ((error: string, message?: string) => void) | undefined,
  action: string,
   
  op: (ws: Workspace) => { ok: true; value: Workspace } | { ok: false; error: string; message?: string },
): boolean {
  const state = get();
  if (!state.activeWorkspaceId) return false;
  const idx = state.workspaces.findIndex((w) => w.id === state.activeWorkspaceId);
  if (idx < 0) return false;
  const result = op(state.workspaces[idx]!);
  if (!result.ok) {
    onError?.(result.error, result.message);
    return false;
  }
  const workspaces = [...state.workspaces];
  workspaces[idx] = result.value;
  const next = { workspaces, activeWorkspaceId: state.activeWorkspaceId };
  set({ ...next, changedElsewhere: false }, false, action);
  persist(next);
  return true;
}

// Convenience: build TimezoneData from a partial input.
export const buildTimezone = buildTimezoneData;
export const defaultWorkspace = createDefaultWorkspace;
