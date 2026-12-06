"use client";

import type { TimezoneData } from "@schemas/timezone";
import { Globe, Plus } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

// The dialog body (search, tabs, city and abbreviation data) loads when the
// dialog first opens; hovering or focusing the Add button starts it early.
const loadPanel = () => import("./add-timezone-panel");
const AddTimezonePanel = dynamic(loadPanel, {
  ssr: false,
  loading: () => <div className="h-[392px] sm:h-[472px]" aria-busy="true" />,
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
        {/* Design-system CTA (design-system/components/Fab): the one primary action. */}
        <button
          type="button"
          className="tg-fab tg-fab--cta"
          aria-label="Add timezone"
          title="Add timezone"
          onPointerEnter={preloadPanel}
          onFocus={preloadPanel}
        >
          <Plus className="tg-icon" aria-hidden="true" />
        </button>
      </DialogTrigger>
      <DialogContent className="glass-card border-white/10 text-white sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl font-light">
            <Globe className="h-5 w-5 text-blue-400" aria-hidden="true" />
            Add Timezone
          </DialogTitle>
        </DialogHeader>
        <AddTimezonePanel
          existingTimezones={existingTimezones}
          onAdd={onAdd}
          onDone={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
