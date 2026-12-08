"use client";

import { useStores } from "@app/stores/store-context";
import {
  createSyncEngine,
  type SyncEngine,
  type SyncEvent,
} from "@app/sync/engine";
import { STORAGE_KEYS } from "@config/index";
import { ensureValidActiveWorkspace } from "@domain/workspace/operations";
import { useKindeBrowserClient } from "@kinde-oss/kinde-auth-nextjs";
import { useEffect, useRef, useState } from "react";

export interface AuthSyncState {
  isAuthenticated: boolean;
  isAuthLoading: boolean;
  user: { given_name?: string | null; email?: string | null } | null;
  isSaving: boolean;
  isLoading: boolean;
  hasServerData: boolean;
  lastSyncedAt: string | null;
  syncError: string | null;
  /** A save is waiting for the connection to return. */
  isOffline: boolean;
  conflict: { kind: "conflict"; message: string } | null;
  saveNow: () => Promise<void>;
  loadFromServer: () => Promise<void>;
  resolveConflictUseServer: () => Promise<void>;
  resolveConflictKeepLocal: () => Promise<void>;
}

const NO_REVISION = -1;

// Tabs share the revision the server last confirmed, so a save from one tab
// (whose data the others already have, through storage) is not a conflict
// for them.
const revision = {
  get(): number {
    try {
      const v = Number(localStorage.getItem(STORAGE_KEYS.syncRevision));
      return Number.isInteger(v) && v >= 0 ? v : NO_REVISION;
    } catch {
      return NO_REVISION;
    }
  },
  set(r: number) {
    try {
      if (r === NO_REVISION) localStorage.removeItem(STORAGE_KEYS.syncRevision);
      else localStorage.setItem(STORAGE_KEYS.syncRevision, String(r));
    } catch {
      // Storage blocked: this tab still syncs, conflicts may be reported.
    }
  },
};

export function useAuthSync(): AuthSyncState {
  const { workspaceStore, userDataClient } = useStores();
  const kinde = useKindeBrowserClient();
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [hasServerData, setHasServerData] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const [conflict, setConflict] = useState<AuthSyncState["conflict"]>(null);
  const conflictServerRef = useRef<
    ReturnType<typeof workspaceStore.getState>["workspaces"] | null
  >(null);
  const conflictActiveIdRef = useRef<string | null>(null);

  // The engine holds timers, so it is created after mount, not during render,
  // and only touched from effects and event handlers.
  const engineRef = useRef<SyncEngine | null>(null);
  useEffect(() => {
    const engine = createSyncEngine({
      client: userDataClient,
      getState: () => {
        const s = workspaceStore.getState();
        return {
          workspaces: s.workspaces,
          activeWorkspaceId: s.activeWorkspaceId,
        };
      },
      getRevision: revision.get,
      setRevision: revision.set,
      onEvent: (event: SyncEvent) => {
        if (event.kind === "offline") {
          setIsSaving(false);
          setIsOffline(true);
        } else if (event.kind === "started") {
          setIsSaving(true);
          setIsOffline(false);
          setSyncError(null);
        } else if (event.kind === "succeeded") {
          setIsSaving(false);
          setLastSyncedAt(event.updatedAt);
          setHasServerData(true);
          setConflict(null);
        } else if (event.kind === "failed") {
          setIsSaving(false);
          setSyncError(event.reason);
        } else if (event.kind === "conflict") {
          setIsSaving(false);
          conflictServerRef.current = event.server.workspaces;
          conflictActiveIdRef.current = event.server.activeWorkspaceId;
          setConflict({ kind: "conflict", message: "Server has newer data" });
        }
      },
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      if (engineRef.current === engine) engineRef.current = null;
    };
  }, [userDataClient, workspaceStore]);

  // Auto-sync on workspace state changes.
  useEffect(() => {
    if (!kinde.isAuthenticated || kinde.isLoading) return;
    const unsub = workspaceStore.subscribe((state, prev) => {
      // Another tab made this change and syncs it itself.
      if (state.changedElsewhere) return;
      if (
        state.workspaces !== prev.workspaces ||
        state.activeWorkspaceId !== prev.activeWorkspaceId
      ) {
        engineRef.current?.scheduleSync();
      }
    });
    return unsub;
  }, [kinde.isAuthenticated, kinde.isLoading, workspaceStore]);

  // On login, check server data — but never auto-load.
  useEffect(() => {
    if (!kinde.isAuthenticated || kinde.isLoading) return;
    let cancelled = false;
    void (async () => {
      const result = await userDataClient.check();
      if (cancelled) return;
      if (result.ok) {
        setHasServerData(result.value.hasData);
        setLastSyncedAt(result.value.lastSynced);
        if (typeof result.value.revision === "number") {
          revision.set(result.value.revision);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [kinde.isAuthenticated, kinde.isLoading, userDataClient]);

  const saveNow = async () => {
    if (!kinde.isAuthenticated) return;
    await engineRef.current?.syncNow();
  };

  const loadFromServer = async () => {
    if (!kinde.isAuthenticated) return;
    setIsLoading(true);
    setSyncError(null);
    try {
      const result = await userDataClient.load();
      if (result.ok && result.value) {
        const fixed = ensureValidActiveWorkspace({
          workspaces: result.value.workspaces,
          activeWorkspaceId: result.value.activeWorkspaceId,
        });
        workspaceStore.getState().replaceState(fixed);
        revision.set(result.value.revision);
        setHasServerData(true);
        setLastSyncedAt(result.value.updatedAt);
        setConflict(null);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const resolveConflictUseServer = async () => {
    if (!conflictServerRef.current) return;
    workspaceStore.getState().replaceState({
      workspaces: conflictServerRef.current,
      activeWorkspaceId: conflictActiveIdRef.current,
    });
    setConflict(null);
    await engineRef.current?.syncNow();
  };

  const resolveConflictKeepLocal = async () => {
    setConflict(null);
    await engineRef.current?.syncNow();
  };

  // Reset on logout. State is adjusted during render when auth flips (no extra
  // render pass); the revision ref is reset in an effect.
  const isAuthenticated = !!kinde.isAuthenticated;
  const [wasAuthenticated, setWasAuthenticated] = useState(isAuthenticated);
  if (wasAuthenticated !== isAuthenticated) {
    setWasAuthenticated(isAuthenticated);
    if (!isAuthenticated) {
      setLastSyncedAt(null);
      setSyncError(null);
      setHasServerData(false);
      setConflict(null);
    }
  }
  useEffect(() => {
    if (!kinde.isAuthenticated) revision.set(NO_REVISION);
  }, [kinde.isAuthenticated]);

  return {
    isAuthenticated,
    isAuthLoading: !!kinde.isLoading,
    user: kinde.user
      ? {
          given_name: kinde.user.given_name ?? null,
          email: kinde.user.email ?? null,
        }
      : null,
    isSaving,
    isLoading,
    hasServerData,
    lastSyncedAt,
    syncError,
    isOffline,
    conflict,
    saveNow,
    loadFromServer,
    resolveConflictUseServer,
    resolveConflictKeepLocal,
  };
}
