"use client";

import type { TimezoneData } from "@schemas/timezone";
import { Dialog, DialogContent, DialogTrigger, Fab } from "@ui/ds";
import { Globe, Plus } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";

// The dialog body (search, tabs, city and abbreviation data) loads when the
// dialog first opens; hovering or focusing the Add button starts it early.
const loadPanel = () => import("./add-timezone-panel");
const AddTimezonePanel = dynamic(loadPanel, {
  ssr: false,
  loading: () => <div className="h-[436px] sm:h-[468px]" aria-busy="true" />,
});
const preloadPanel = () => void loadPanel();

interface AddTimezoneDialogProps {
  existingTimezones: TimezoneData[];
  onAdd: (timezone: TimezoneData) => boolean;
}

export function AddTimezoneDialog({
  existingTimezones,
  onAdd,
}: AddTimezoneDialogProps) {
  const [open, setOpen] = useState(false);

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
          onAdd={onAdd}
          onDone={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
