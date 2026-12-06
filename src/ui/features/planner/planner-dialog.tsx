"use client";

import { Dialog, DialogContent } from "@ui/ds";
import { CalendarClock } from "lucide-react";
import dynamic from "next/dynamic";

import type { PlannerPanelProps } from "./planner-panel";

const loadPanel = () => import("./planner-panel");
const PlannerPanel = dynamic(loadPanel, {
  ssr: false,
  loading: () => <div className="h-[520px]" aria-busy="true" />,
});
export const preloadPlanner = () => void loadPanel();

interface PlannerDialogProps extends PlannerPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function PlannerDialog({
  open,
  onOpenChange,
  onPick,
  ...panel
}: PlannerDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="Find a meeting time"
        wide
        icon={<CalendarClock className="tg-icon" aria-hidden="true" />}
        className="max-w-[1200px]"
      >
        {open && (
          <PlannerPanel
            {...panel}
            onPick={at => {
              onPick(at);
              onOpenChange(false);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
