"use client";

import * as AlertPrimitive from "@radix-ui/react-alert-dialog";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

import type { Tone } from "@/design-system";
import { cn } from "@/lib/utils";

import { IconButton } from "./button";

const OVERLAY =
  "fixed inset-0 z-tg-overlay bg-tg-scrim data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0";
const PANEL =
  "tg-glass-overlay tg-dialog fixed left-1/2 top-1/2 z-tg-overlay max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto tg-scroll data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

export interface DialogContentProps extends ComponentProps<
  typeof DialogPrimitive.Content
> {
  title: string;
  icon?: ReactNode;
  tone?: Tone;
  /** Visible description; also announced when the dialog opens. */
  description?: ReactNode;
  /** Wider panel for lists (manage workspaces). */
  wide?: boolean;
}

/** Design-system Dialog (design-system/components/Dialog) on Radix Dialog. */
export function DialogContent({
  title,
  icon,
  tone,
  description,
  wide,
  className,
  children,
  ...props
}: DialogContentProps) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className={OVERLAY} />
      <DialogPrimitive.Content
        data-tone={tone}
        className={cn(PANEL, wide ? "max-w-2xl" : "max-w-lg", className)}
        // Without a description, say so: a hidden copy of the title would be
        // read twice by screen readers.
        {...(description ? {} : { "aria-describedby": undefined })}
        {...props}
      >
        <div className="flex items-start justify-between gap-3">
          <DialogPrimitive.Title className="tg-dialog__title">
            {icon}
            {title}
          </DialogPrimitive.Title>
          <DialogPrimitive.Close asChild>
            <IconButton label="Close" size="sm">
              <X className="tg-icon" aria-hidden="true" />
            </IconButton>
          </DialogPrimitive.Close>
        </div>
        {description && (
          <DialogPrimitive.Description className="tg-dialog__body">
            {description}
          </DialogPrimitive.Description>
        )}
        <div className="mt-4">{children}</div>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export function DialogFooter({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("tg-dialog__foot", className)} {...props} />;
}

export interface ConfirmDialogProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: ReactNode;
  title: string;
  icon?: ReactNode;
  tone?: Tone;
  description: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  /** Runs when Cancel is pressed (not on Escape or an outside click). */
  onCancel?: () => void;
}

/**
 * A confirm dialog for actions that cannot be undone (Radix AlertDialog:
 * focus starts on Cancel). Prefer Undo in a toast for anything reversible.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  trigger,
  title,
  icon,
  tone = "danger",
  description,
  confirmLabel,
  cancelLabel = "Cancel",
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <AlertPrimitive.Root open={open} onOpenChange={onOpenChange}>
      {trigger && (
        <AlertPrimitive.Trigger asChild>{trigger}</AlertPrimitive.Trigger>
      )}
      <AlertPrimitive.Portal>
        <AlertPrimitive.Overlay className={OVERLAY} />
        <AlertPrimitive.Content
          data-tone={tone}
          className={cn(PANEL, "max-w-md")}
        >
          <AlertPrimitive.Title className="tg-dialog__title">
            {icon}
            {title}
          </AlertPrimitive.Title>
          <AlertPrimitive.Description className="tg-dialog__body">
            {description}
          </AlertPrimitive.Description>
          <div className="tg-dialog__foot">
            <AlertPrimitive.Cancel
              className="tg-btn tg-btn--glass"
              onClick={onCancel}
            >
              {cancelLabel}
            </AlertPrimitive.Cancel>
            <AlertPrimitive.Action
              className="tg-btn tg-btn--tinted"
              data-tone={tone}
              onClick={onConfirm}
            >
              {confirmLabel}
            </AlertPrimitive.Action>
          </div>
        </AlertPrimitive.Content>
      </AlertPrimitive.Portal>
    </AlertPrimitive.Root>
  );
}
