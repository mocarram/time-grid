// Debounced sync engine with optimistic concurrency, exponential backoff
// retries, and a typed event stream the UI can subscribe to.

import { LIMITS } from "@config/index";
import type { UserDataClient } from "@infra/api/user-data";
import { logger } from "@infra/logger/index";
import type { UserDataV2 } from "@schemas/sync";
import type { Workspace } from "@schemas/workspace";

const log = logger.scoped("sync");

export type SyncEvent =
  | { kind: "started" }
  | { kind: "succeeded"; revision: number; updatedAt: string }
  | { kind: "failed"; reason: string; willRetry: boolean }
  | { kind: "conflict"; server: UserDataV2 }
  /** No connection: the sync runs when it returns. */
  | { kind: "offline" };

export interface SyncEngineOptions {
  client: UserDataClient;
  /** Returns the current state to sync. */
  getState: () => { workspaces: Workspace[]; activeWorkspaceId: string | null };
  /** Returns the current revision the client believes the server is on. */
  getRevision: () => number;
  /** Setter for revision once the server confirms. */
  setRevision: (revision: number) => void;
  /** Subscribe to events. */
  onEvent?: (event: SyncEvent) => void;
  /** Debounce window for auto-sync. */
  debounceMs?: number;
  /** Override timer factory for tests. */
  timers?: TimerFactory;
  /** Override connectivity for tests. */
  connectivity?: Connectivity;
}

export interface Connectivity {
  isOnline: () => boolean;
  /** Calls back when the connection returns; returns an unsubscribe. */
  onOnline: (fn: () => void) => () => void;
}

const BROWSER_CONNECTIVITY: Connectivity = {
  isOnline: () => typeof navigator === "undefined" || navigator.onLine !== false,
  onOnline: (fn) => {
    if (typeof window === "undefined") return () => {};
    window.addEventListener("online", fn);
    return () => window.removeEventListener("online", fn);
  },
};

export interface TimerFactory {
  setTimeout: (fn: () => void, ms: number) => unknown;
  clearTimeout: (handle: unknown) => void;
}

const DEFAULT_TIMERS: TimerFactory = {
  setTimeout: (fn, ms) => globalThis.setTimeout(fn, ms),
  clearTimeout: (handle) => globalThis.clearTimeout(handle as ReturnType<typeof setTimeout>),
};

export interface SyncEngine {
  /** Schedule a debounced sync. */
  scheduleSync: () => void;
  /** Trigger an immediate sync (cancels any pending debounce). */
  syncNow: () => Promise<void>;
  /** Cancel any pending work. */
  dispose: () => void;
}

export function createSyncEngine(opts: SyncEngineOptions): SyncEngine {
  const {
    client,
    getState,
    getRevision,
    setRevision,
    onEvent,
    debounceMs = LIMITS.syncDebounceMs,
    timers = DEFAULT_TIMERS,
    connectivity = BROWSER_CONNECTIVITY,
  } = opts;

  let pendingTimer: unknown | null = null;
  let inFlight: Promise<void> | null = null;
  let attempt = 0;
  let disposed = false;
  let waitingForConnection = false;

  const emit = (event: SyncEvent) => {
    try {
      onEvent?.(event);
    } catch (e) {
      log.warn("onEvent threw", { error: String(e) });
    }
  };

  const cancelPending = () => {
    if (pendingTimer !== null) {
      timers.clearTimeout(pendingTimer);
      pendingTimer = null;
    }
  };

  const performSync = async (): Promise<void> => {
    if (disposed) return;
    if (inFlight) return inFlight;
    cancelPending();
    if (!connectivity.isOnline()) {
      waitingForConnection = true;
      emit({ kind: "offline" });
      return;
    }
    emit({ kind: "started" });
    const state = getState();
    const expectedRevision = getRevision();
    inFlight = (async () => {
      const result = await client.save(
        {
          workspaces: state.workspaces,
          activeWorkspaceId: state.activeWorkspaceId,
          expectedRevision: expectedRevision >= 0 ? expectedRevision : undefined,
        },
      );
      if (result.ok) {
        attempt = 0;
        setRevision(result.value.revision);
        emit({
          kind: "succeeded",
          revision: result.value.revision,
          updatedAt: result.value.updatedAt,
        });
        return;
      }
      const error = result.error;
      if ("kind" in error && error.kind === "conflict") {
        attempt = 0;
        setRevision(error.server.revision);
        emit({ kind: "conflict", server: error.server });
        return;
      }
      const retryable =
        "kind" in error &&
        (error.kind === "network" ||
          error.kind === "timeout" ||
          (error.kind === "http" && error.status >= 500));
      if (error.kind === "network" && !connectivity.isOnline()) {
        attempt = 0;
        waitingForConnection = true;
        emit({ kind: "offline" });
        return;
      }
      if (retryable && attempt < LIMITS.syncRetryMaxAttempts - 1) {
        attempt++;
        const delay = LIMITS.syncRetryBaseMs * 2 ** (attempt - 1);
        emit({ kind: "failed", reason: errorString(error), willRetry: true });
        pendingTimer = timers.setTimeout(() => {
          pendingTimer = null;
          inFlight = null;
          void performSync();
        }, delay);
        return;
      }
      attempt = 0;
      emit({ kind: "failed", reason: errorString(error), willRetry: false });
    })().finally(() => {
      inFlight = null;
    });
    return inFlight;
  };

  const unsubscribeOnline = connectivity.onOnline(() => {
    if (!waitingForConnection || disposed) return;
    waitingForConnection = false;
    void performSync();
  });

  return {
    scheduleSync() {
      if (disposed) return;
      cancelPending();
      pendingTimer = timers.setTimeout(() => {
        pendingTimer = null;
        void performSync();
      }, debounceMs);
    },
    syncNow() {
      if (disposed) return Promise.resolve();
      cancelPending();
      return performSync();
    },
    dispose() {
      disposed = true;
      cancelPending();
      unsubscribeOnline();
    },
  };
}

function errorString(err: unknown): string {
  if (typeof err !== "object" || !err) return String(err);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const e = err as any;
  if (e.kind === "http") return `http_${e.status}`;
  return e.kind ?? "unknown";
}
