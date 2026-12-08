"use client";

import type { Workspace } from "@schemas/workspace";
import {
  ConfirmDialog,
  Dialog,
  DialogContent,
  IconButton,
  IconTile,
  Pill,
} from "@ui/ds";
import { CircleCheck, Pencil, Settings, Trash2 } from "lucide-react";
import { useState } from "react";

import { WorkspaceGlyph } from "./icon-registry";
import { WorkspaceForm } from "./workspace-form";

interface ManageWorkspacesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaces: Workspace[];
  activeWorkspaceId: string | null;
  onUpdate: (id: string, updates: Partial<Workspace>) => void;
  onDelete: (id: string) => void;
  onSetActive: (id: string) => void;
}

const count = (n: number) => `${n} timezone${n === 1 ? "" : "s"}`;

export function ManageWorkspacesDialog({
  open,
  onOpenChange,
  workspaces,
  activeWorkspaceId,
  onUpdate,
  onDelete,
  onSetActive,
}: ManageWorkspacesDialogProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const canDelete = workspaces.length > 1;

  return (
    <Dialog
      open={open}
      onOpenChange={next => {
        if (!next) setEditingId(null);
        onOpenChange(next);
      }}
    >
      <DialogContent
        title="Manage Workspaces"
        wide
        icon={<Settings className="tg-icon" aria-hidden="true" />}
      >
        <ul
          className="m-0 flex list-none flex-col gap-3 p-0"
          aria-label="Workspaces"
        >
          {workspaces.map(ws => {
            const isActive = ws.id === activeWorkspaceId;
            return (
              <li
                key={ws.id}
                className="tg-glass-raised rounded-tg-control p-4"
              >
                {editingId === ws.id ? (
                  <WorkspaceForm
                    initial={{
                      name: ws.name,
                      description: ws.description ?? "",
                      color: ws.color,
                      icon: ws.icon,
                    }}
                    submitLabel="Save"
                    onSubmit={input => {
                      onUpdate(ws.id, {
                        ...input,
                        description: input.description,
                      });
                      setEditingId(null);
                    }}
                    onCancel={() => setEditingId(null)}
                  />
                ) : (
                  <div className="flex items-center gap-3">
                    <IconTile accent={ws.color}>
                      <WorkspaceGlyph
                        name={ws.icon}
                        className="tg-icon"
                        aria-hidden="true"
                      />
                    </IconTile>
                    <div className="tg-trigger__text">
                      <span className="flex items-center gap-2">
                        <span className="tg-trigger__title">{ws.name}</span>
                        {isActive && (
                          <Pill tone="accent" size="sm">
                            Active
                          </Pill>
                        )}
                      </span>
                      {ws.description && (
                        <span className="tg-trigger__sub">
                          {ws.description}
                        </span>
                      )}
                      <span className="tg-trigger__sub">
                        {count(ws.timezones.length)}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      {!isActive && (
                        <IconButton
                          label={`Make ${ws.name} active`}
                          size="sm"
                          tone="accent"
                          onClick={() => onSetActive(ws.id)}
                        >
                          <CircleCheck className="tg-icon" aria-hidden="true" />
                        </IconButton>
                      )}
                      <IconButton
                        label={`Edit ${ws.name}`}
                        size="sm"
                        onClick={() => setEditingId(ws.id)}
                      >
                        <Pencil className="tg-icon" aria-hidden="true" />
                      </IconButton>
                      {canDelete && (
                        <ConfirmDialog
                          trigger={
                            <IconButton
                              label={`Delete ${ws.name}`}
                              size="sm"
                              tone="danger"
                            >
                              <Trash2 className="tg-icon" aria-hidden="true" />
                            </IconButton>
                          }
                          icon={
                            <Trash2 className="tg-icon" aria-hidden="true" />
                          }
                          title="Delete Workspace"
                          description={
                            <>
                              Delete <strong>{ws.name}</strong>
                              {ws.timezones.length > 0 && (
                                <> and its {count(ws.timezones.length)}</>
                              )}
                              ? This can&apos;t be undone.
                            </>
                          }
                          confirmLabel="Delete"
                          onConfirm={() => onDelete(ws.id)}
                        />
                      )}
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
