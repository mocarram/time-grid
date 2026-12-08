"use client";

import type { TimezoneData } from "@schemas/timezone";
import { Dialog, DialogContent, DialogTrigger, Fab } from "@ui/ds";
import { Globe, Plus } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";

// The dialog body (search, tabs, abbreviation data) loads when the dialog
// first opens, and the place list with it.
const loadPanel = () => import("./add-timezone-panel");
const AddTimezonePanel = dynamic(loadPanel, {
  ssr: false,
  loading: () => <div className="h-[436px] sm:h-[468px]" aria-busy="true" />,
});
// Hovering or focusing Add also starts the place list download.
const preloadPanel = () => void loadPanel().then(m => m.preloadPlaces());
export const preloadAddPanel = preloadPanel;

interface AddTimezoneDialogProps {
  existingTimezones: TimezoneData[];
  full?: boolean;
  onAdd: (timezone: TimezoneData) => boolean;
  /** Open on mount (the installed app's "Add timezone" shortcut). */
  defaultOpen?: boolean;
}

export function AddTimezoneDialog({
  existingTimezones,
  full = false,
  onAdd,
  defaultOpen = false,
}: AddTimezoneDialogProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {/* The one primary action: the aqua CTA. */}
        <Fab
          label="Add timezone"
          variant="cta"
          onPointerEnter={preloadPanel}
          onFocus={preloadPanel}
        >
          <Plus className="tg-icon" aria-hidden="true" />
        </Fab>
      </DialogTrigger>
      <DialogContent
        title="Add Timezone"
        icon={<Globe className="tg-icon" aria-hidden="true" />}
      >
        <AddTimezonePanel
          existingTimezones={existingTimezones}
          full={full}
          onAdd={onAdd}
          onDone={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
