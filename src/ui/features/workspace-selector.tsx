"use client";

import type { WorkspaceColor, WorkspaceIcon } from "@config/index";
import type { Workspace } from "@schemas/workspace";
import {
  IconTile,
  Menu,
  MenuContent,
  MenuItem,
  MenuLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
  Pill,
} from "@ui/ds";
import { ChevronDown, Plus, Settings } from "lucide-react";
import { useState } from "react";

import { CreateWorkspaceDialog } from "./create-workspace-dialog";
import { WorkspaceGlyph } from "./icon-registry";
import { ManageWorkspacesDialog } from "./manage-workspaces-dialog";

interface WorkspaceSelectorProps {
  workspaces: Workspace[];
  activeWorkspace: Workspace | null;
  onSelect: (id: string) => void;
  onCreate: (input: {
    name: string;
    description?: string;
    color: WorkspaceColor;
    icon: WorkspaceIcon;
  }) => string | null;
  onUpdate: (id: string, updates: Partial<Workspace>) => void;
  onDelete: (id: string) => void;
}

const count = (n: number) => `${n} timezone${n === 1 ? "" : "s"}`;

/** Design-system WorkspaceSwitcher (design-system/components/WorkspaceSwitcher). */
export function WorkspaceSelector({
  workspaces,
  activeWorkspace,
  onSelect,
  onCreate,
  onUpdate,
  onDelete,
}: WorkspaceSelectorProps) {
  const [createOpen, setCreateOpen] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);

  if (!activeWorkspace) return null;

  return (
    <>
      <Menu>
        <MenuTrigger asChild>
          <button
            type="button"
            className="tg-glass-control tg-trigger w-full sm:w-auto sm:min-w-[200px]"
            aria-label={`Workspace: ${activeWorkspace.name}. Switch workspace`}
          >
            <IconTile accent={activeWorkspace.color}>
              <WorkspaceGlyph
                name={activeWorkspace.icon}
                className="tg-icon"
                aria-hidden="true"
              />
            </IconTile>
            <span className="tg-trigger__text">
              <span className="tg-trigger__title">{activeWorkspace.name}</span>
              <span className="tg-trigger__sub">
                {count(activeWorkspace.timezones.length)}
              </span>
            </span>
            <ChevronDown className="tg-icon" aria-hidden="true" />
          </button>
        </MenuTrigger>
        <MenuContent
          align="start"
          className="w-[var(--radix-dropdown-menu-trigger-width)] min-w-64"
        >
          <MenuLabel>Workspaces</MenuLabel>
          <MenuSeparator />
          <MenuRadioGroup value={activeWorkspace.id} onValueChange={onSelect}>
            {workspaces.map(ws => {
              const active = ws.id === activeWorkspace.id;
              return (
                <MenuRadioItem key={ws.id} value={ws.id}>
                  <IconTile accent={ws.color}>
                    <WorkspaceGlyph
                      name={ws.icon}
                      className="tg-icon"
                      aria-hidden="true"
                    />
                  </IconTile>
                  <span className="tg-trigger__text">
                    <span className="tg-trigger__title">{ws.name}</span>
                    <span className="tg-trigger__sub">
                      {count(ws.timezones.length)}
                    </span>
                  </span>
                  {active && (
                    <Pill tone="accent" aria-hidden="true">
                      Active
                    </Pill>
                  )}
                </MenuRadioItem>
              );
            })}
          </MenuRadioGroup>
          <MenuSeparator />
          <MenuItem tone="success" onSelect={() => setCreateOpen(true)}>
            <IconTile tone="success">
              <Plus className="tg-icon" aria-hidden="true" />
            </IconTile>
            Create Workspace
          </MenuItem>
          <MenuItem onSelect={() => setManageOpen(true)}>
            <IconTile>
              <Settings className="tg-icon" aria-hidden="true" />
            </IconTile>
            Manage Workspaces
          </MenuItem>
        </MenuContent>
      </Menu>
      <CreateWorkspaceDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreate={onCreate}
      />
      <ManageWorkspacesDialog
        open={manageOpen}
        onOpenChange={setManageOpen}
        workspaces={workspaces}
        activeWorkspaceId={activeWorkspace.id}
        onUpdate={onUpdate}
        onDelete={onDelete}
        onSetActive={onSelect}
      />
    </>
  );
}
