"use client";

import { Dialog, DialogContent } from "@ui/ds";
import { Download, Share,SquarePlus } from "lucide-react";

interface InstallDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** iOS has no install prompt: the steps, shown once asked. */
export function InstallDialog({ open, onOpenChange }: InstallDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="Install TimeGrid"
        icon={<Download className="tg-icon" aria-hidden="true" />}
        description="Add it to your Home Screen to open it like an app, offline too."
      >
        <ol className="tg-dialog__body m-0 flex list-decimal flex-col gap-2 pl-5">
          <li>
            In Safari, tap Share{" "}
            <Share className="tg-icon inline align-[-2px]" aria-hidden="true" />{" "}
            (the square with an arrow pointing up).
          </li>
          <li>
            Choose Add to Home Screen{" "}
            <SquarePlus
              className="tg-icon inline align-[-2px]"
              aria-hidden="true"
            />
            .
          </li>
          <li>Tap Add.</li>
        </ol>
      </DialogContent>
    </Dialog>
  );
}
