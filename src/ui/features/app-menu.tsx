"use client";

import { useInstallPrompt } from "@app/hooks/use-install-prompt";
import { useStores } from "@app/stores/store-context";
import { BACKUP_MAX_BYTES } from "@schemas/backup";
import { notify, SpeedDial, type SpeedDialAction } from "@ui/ds";
import { resolveTheme } from "@ui/theme/theme";
import {
  CircleHelp,
  Download,
  MonitorDown,
  Moon,
  Settings,
  Share2,
  Sun,
  Upload,
} from "lucide-react";
import dynamic from "next/dynamic";
import { useRef, useState } from "react";

import { copyShareLink } from "./share";

// Each dialog loads the first time it opens.
const SettingsDialog = dynamic(
  () => import("./settings-dialog").then(m => m.SettingsDialog),
  { ssr: false }
);
const HelpDialog = dynamic(
  () => import("./help-dialog").then(m => m.HelpDialog),
  { ssr: false }
);
const InstallDialog = dynamic(
  () => import("./install-dialog").then(m => m.InstallDialog),
  { ssr: false }
);
const loadBackup = () => import("@domain/backup/backup");

const icon = (Icon: typeof Share2) => (
  <Icon className="tg-icon" aria-hidden="true" />
);

/** The speed dial's actions and the dialogs they open. */
export function AppMenu({ onShare }: { onShare: () => string | null }) {
  const { workspaceStore, settingsStore } = useStores();
  const theme = settingsStore(s => s.theme);
  const install = useInstallPrompt();
  const [dialog, setDialog] = useState<"settings" | "help" | "install" | null>(
    null
  );
  // Dialogs load on first use and then stay mounted: unmounting a dialog as it
  // closes can leave the page unclickable (Radix restores pointer events on
  // its own close, not on unmount).
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set());
  const open = (key: "settings" | "help" | "install") => {
    setOpened(o => (o.has(key) ? o : new Set(o).add(key)));
    setDialog(key);
  };
  const fileInput = useRef<HTMLInputElement>(null);

  const isLight = resolveTheme(theme) === "daylight";

  const exportWorkspaces = async () => {
    const { exportBackup, backupFileName } = await loadBackup();
    const { workspaces, activeWorkspaceId } = workspaceStore.getState();
    const blob = new Blob(
      [
        JSON.stringify(
          exportBackup({ workspaces, activeWorkspaceId }),
          null,
          2
        ),
      ],
      { type: "application/json" }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = backupFileName();
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify({
      tone: "success",
      title: "Workspaces exported",
      description: `Saved as ${a.download}.`,
    });
  };

  const importWorkspaces = async (file: File) => {
    const invalid = (description?: string) =>
      notify({
        tone: "danger",
        title: "That isn't a TimeGrid backup",
        description,
      });
    if (file.size > BACKUP_MAX_BYTES)
      return invalid("The file is larger than any backup can be (1 MB).");
    let data: unknown;
    try {
      data = JSON.parse(await file.text());
    } catch {
      return invalid("It isn't valid JSON.");
    }
    const { importBackup } = await loadBackup();
    const { workspaces, activeWorkspaceId, replaceState } =
      workspaceStore.getState();
    const result = importBackup({ workspaces, activeWorkspaceId }, data);
    if (!result.ok) return invalid(result.message);
    const { added, skipped, state } = result.value;
    if (added === 0)
      return notify({
        tone: "warning",
        title: "Nothing imported",
        description: "You already have the most workspaces allowed (50).",
      });
    replaceState(state);
    notify({
      tone: "success",
      title: `Imported ${added} workspace${added === 1 ? "" : "s"}`,
      description: skipped
        ? `${skipped} left out: the limit is 50.`
        : "Switch to them from the workspace menu.",
    });
  };

  const actions: SpeedDialAction[] = [
    {
      id: "share",
      label: "Share view",
      icon: icon(Share2),
      tone: "success",
      onSelect: () => void copyShareLink(onShare()),
    },
    {
      id: "settings",
      label: "Settings",
      icon: icon(Settings),
      onSelect: () => open("settings"),
    },
    {
      id: "theme",
      label: isLight ? "Dark theme" : "Light theme",
      icon: icon(isLight ? Moon : Sun),
      onSelect: () =>
        settingsStore
          .getState()
          .update({ theme: isLight ? "midnight" : "daylight" }),
    },
    {
      id: "export",
      label: "Export workspaces",
      icon: icon(Download),
      onSelect: () => void exportWorkspaces(),
    },
    {
      id: "import",
      label: "Import workspaces",
      icon: icon(Upload),
      onSelect: () => fileInput.current?.click(),
    },
    {
      id: "help",
      label: "Help",
      icon: icon(CircleHelp),
      onSelect: () => open("help"),
    },
    ...(install.kind === "none"
      ? []
      : [
          {
            id: "install",
            label: "Install app",
            icon: icon(MonitorDown),
            tone: "accent" as const,
            onSelect: () =>
              install.kind === "prompt"
                ? void install.install()
                : open("install"),
          },
        ]),
  ];

  return (
    <>
      <SpeedDial actions={actions} />
      <input
        ref={fileInput}
        type="file"
        accept="application/json,.json"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={e => {
          const file = e.target.files?.[0];
          e.target.value = ""; // the same file can be chosen again
          if (file) void importWorkspaces(file);
        }}
      />
      {opened.has("settings") && (
        <SettingsDialog
          open={dialog === "settings"}
          onOpenChange={o => setDialog(o ? "settings" : null)}
        />
      )}
      {opened.has("help") && (
        <HelpDialog
          open={dialog === "help"}
          onOpenChange={o => setDialog(o ? "help" : null)}
        />
      )}
      {opened.has("install") && (
        <InstallDialog
          open={dialog === "install"}
          onOpenChange={o => setDialog(o ? "install" : null)}
        />
      )}
    </>
  );
}
