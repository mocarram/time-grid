"use client";

import { useStores } from "@app/stores/store-context";
import { notify, Toaster } from "@ui/ds";
import { applyTheme } from "@ui/theme/theme";
import { useEffect } from "react";

/** Page-wide behaviour: theme, connection notices and the toast stack. */
export function AppChrome() {
  const { settingsStore } = useStores();
  const theme = settingsStore(s => s.theme);

  useEffect(() => {
    applyTheme(theme);
    if (theme !== "system") return;
    const media = matchMedia("(prefers-color-scheme: light)");
    const onChange = () => applyTheme("system");
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [theme]);

  useEffect(() => {
    const offline = () =>
      notify({
        tone: "warning",
        title: "You're offline",
        description:
          "Everything keeps working. Changes are saved here and sync when you reconnect.",
      });
    const online = () => notify({ tone: "success", title: "Back online" });
    window.addEventListener("offline", offline);
    window.addEventListener("online", online);
    return () => {
      window.removeEventListener("offline", offline);
      window.removeEventListener("online", online);
    };
  }, []);

  return <Toaster />;
}

/** Saved data that could not be read, kept under `key`: offer it as a file. */
function downloadKeptCopy(key: string) {
  const kept = localStorage.getItem(key);
  if (!kept) return;
  const url = URL.createObjectURL(new Blob([kept], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "timegrid-unreadable-data.json";
  a.click();
  URL.revokeObjectURL(url);
}

/** Store failures in words. */
export function reportStoreError(error: string, message?: string): void {
  if (error === "unreadable") {
    notify({
      tone: "warning",
      title: "Your saved workspaces couldn't be read",
      description: message
        ? "TimeGrid started fresh and kept a copy of the old data on this device."
        : "TimeGrid started fresh. The browser had no room to keep a copy.",
      ...(message
        ? {
            action: {
              label: "Download the copy",
              onSelect: () => downloadKeptCopy(message),
            },
          }
        : {}),
    });
    return;
  }
  const text: Record<string, [string, string?]> = {
    duplicate: ["Already in this workspace", message],
    duplicate_of_reference: ["That's your reference timezone", message],
    timezones_full: [
      "This workspace is full",
      "A workspace holds up to 50 timezones.",
    ],
    workspaces_full: [
      "Too many workspaces",
      "Delete one before creating another.",
    ],
    last_workspace: ["Keep at least one workspace"],
    invalid_timezone: ["Unknown time zone", message],
    quota: [
      "Couldn't save on this device",
      "Storage is full. Export your workspaces to keep a copy.",
    ],
    denied: [
      "Couldn't save on this device",
      "The browser blocks storage for this site.",
    ],
    unavailable: [
      "Couldn't save on this device",
      "Storage is unavailable in this browser mode.",
    ],
  };
  const [title, description] = text[error] ?? ["Something went wrong", message];
  notify({ tone: "danger", title, description });
}
