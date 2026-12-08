"use client";

import { createSettingsStore, type SettingsStore } from "@app/stores/settings-store";
import {
  createTimeStateStore,
  type TimeStateStore,
} from "@app/stores/time-state-store";
import {
  createWorkspaceStore,
  type WorkspaceStoreState,
} from "@app/stores/workspace-store";
import {
  createUserDataClient,
  type UserDataClient,
} from "@infra/api/user-data";
import { createStorageAdapter } from "@infra/storage/local";
import { createContext, type ReactNode, useContext, useState } from "react";
import type { StoreApi, UseBoundStore } from "zustand";

interface StoresContextValue {
  workspaceStore: UseBoundStore<StoreApi<WorkspaceStoreState>>;
  timeStateStore: UseBoundStore<StoreApi<TimeStateStore>>;
  settingsStore: UseBoundStore<StoreApi<SettingsStore>>;
  userDataClient: UserDataClient;
}

const StoresContext = createContext<StoresContextValue | null>(null);

export function StoresProvider({
  children,
  onError,
}: {
  children: ReactNode;
  /** Store failures (duplicate zone, storage full) for the UI to report. */
  onError?: (error: string, message?: string) => void;
}) {
  // Created once for the page's life: a later onError is not picked up.
  const [value] = useState<StoresContextValue>(() => ({
    workspaceStore: createWorkspaceStore({
      storage: createStorageAdapter({
        // The UI says so and offers the kept copy (message = its key).
        onUnreadable: key => onError?.("unreadable", key ?? undefined),
      }),
      onError,
    }),
    timeStateStore: createTimeStateStore(),
    settingsStore: createSettingsStore(),
    userDataClient: createUserDataClient(),
  }));
  return (
    <StoresContext.Provider value={value}>{children}</StoresContext.Provider>
  );
}

export function useStores(): StoresContextValue {
  const ctx = useContext(StoresContext);
  if (!ctx) throw new Error("useStores called outside StoresProvider");
  return ctx;
}
