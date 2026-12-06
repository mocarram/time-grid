"use client";

import type { WorkspaceColor, WorkspaceIcon } from "@config/index";
import { Dialog, DialogContent } from "@ui/ds";
import { Plus } from "lucide-react";

import { WorkspaceForm } from "./workspace-form";

interface CreateWorkspaceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: (input: {
    name: string;
    description?: string;
    color: WorkspaceColor;
    icon: WorkspaceIcon;
  }) => string | null;
}

export function CreateWorkspaceDialog({
  open,
  onOpenChange,
  onCreate,
}: CreateWorkspaceDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="Create Workspace"
        tone="success"
        icon={<Plus className="tg-icon" aria-hidden="true" />}
      >
        {/* Mounted only while open, so the form starts empty each time. */}
        <WorkspaceForm
          submitLabel="Create Workspace"
          submitTone="success"
          onSubmit={input => {
            if (onCreate(input)) onOpenChange(false);
          }}
          onCancel={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
