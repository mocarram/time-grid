"use client";

import type { AuthSyncState } from "@app/hooks/use-auth-sync";
import { STORAGE_KEYS } from "@config/index";
import { LoginLink, LogoutLink } from "@kinde-oss/kinde-auth-nextjs/components";
import { ConfirmDialog, IconButton, IconTile, StatusDot } from "@ui/ds";
import {
  ChevronRight,
  CloudDownload,
  CloudUpload,
  Loader2,
  LogOut,
  TriangleAlert,
  User,
  UserCheck,
} from "lucide-react";

import { formatRelativeTime } from "./relative-time";

interface AuthButtonProps {
  authSync: AuthSyncState;
}

/** The signed-out state: a plain link, no session check needed to show it. */
export function SignInLink() {
  return (
    <LoginLink
      className="tg-glass-control tg-trigger w-full no-underline sm:w-auto"
      onClick={() => {
        try {
          localStorage.setItem(STORAGE_KEYS.signedInHint, "1");
        } catch {
          // Storage blocked: the next visit shows this link until signed in.
        }
      }}
    >
      <IconTile tone="accent">
        <User className="tg-icon" aria-hidden="true" />
      </IconTile>
      <span className="tg-trigger__text">
        <span className="tg-trigger__title">Sign In</span>
        <span className="tg-trigger__sub">Sync across devices</span>
      </span>
      <ChevronRight className="tg-icon" aria-hidden="true" />
    </LoginLink>
  );
}

/** Design-system AccountButton (design-system/components/AccountButton). */
export function AuthButton({ authSync }: AuthButtonProps) {
  const {
    isAuthenticated,
    isAuthLoading,
    user,
    isSaving,
    isLoading,
    syncError,
    isOffline,
    hasServerData,
    lastSyncedAt,
    conflict,
    saveNow,
    loadFromServer,
    resolveConflictUseServer,
    resolveConflictKeepLocal,
  } = authSync;

  if (isAuthLoading) {
    return (
      <span
        role="status"
        className="tg-skeleton block h-12 w-full sm:w-[232px]"
      >
        <span className="sr-only">Checking sign-in</span>
      </span>
    );
  }

  if (!isAuthenticated || !user) return <SignInLink />;

  const name = user.given_name || user.email?.split("@")[0] || "Signed in";
  const busy = isSaving || isLoading;
  const status = isOffline
    ? "Offline: changes sync when you're back"
    : syncError
      ? `Sync failed: ${syncError}`
      : isSaving
        ? "Saving…"
        : isLoading
          ? "Loading…"
          : lastSyncedAt
            ? `Synced ${formatRelativeTime(lastSyncedAt)}`
            : "Not synced yet";
  const spinner = (
    <Loader2 className="tg-icon animate-spin" aria-hidden="true" />
  );

  return (
    <div className="flex items-center gap-2">
      <div className="tg-glass-control tg-trigger tg-trigger--static min-w-0 flex-1 sm:max-w-60">
        <IconTile tone={syncError ? "danger" : "success"}>
          {syncError ? (
            <TriangleAlert className="tg-icon" aria-hidden="true" />
          ) : (
            <UserCheck className="tg-icon" aria-hidden="true" />
          )}
        </IconTile>
        <span className="tg-trigger__text">
          <span className="tg-trigger__title" title={name}>
            {name}
          </span>
          <span className="tg-trigger__sub" role="status" title={status}>
            {status}
          </span>
        </span>
      </div>
      <IconButton
        label="Save to cloud"
        size="lg"
        tone="accent"
        className="relative"
        onClick={() => void saveNow()}
        disabled={busy}
      >
        {isSaving ? (
          spinner
        ) : (
          <CloudUpload className="tg-icon" aria-hidden="true" />
        )}
        {isOffline && <StatusDot state="pending" />}
      </IconButton>
      <IconButton
        label={
          hasServerData
            ? "Load from cloud"
            : "Load from cloud (nothing saved yet)"
        }
        size="lg"
        tone="success"
        className="relative"
        onClick={() => void loadFromServer()}
        disabled={busy || !hasServerData}
      >
        {isLoading ? (
          spinner
        ) : (
          <CloudDownload className="tg-icon" aria-hidden="true" />
        )}
        {hasServerData && <StatusDot />}
      </IconButton>
      <IconButton label="Sign out" size="lg" tone="danger" asChild>
        <LogoutLink>
          <LogOut className="tg-icon" aria-hidden="true" />
        </LogoutLink>
      </IconButton>

      <ConfirmDialog
        open={!!conflict}
        tone="warning"
        icon={<TriangleAlert className="tg-icon" aria-hidden="true" />}
        title="Cloud copy changed"
        description="Your workspaces were changed on another device since this one last synced. Keep this device's version, or replace it with the cloud copy?"
        cancelLabel="Keep this device's"
        confirmLabel="Use cloud copy"
        onCancel={() => void resolveConflictKeepLocal()}
        onConfirm={() => void resolveConflictUseServer()}
      />
    </div>
  );
}
