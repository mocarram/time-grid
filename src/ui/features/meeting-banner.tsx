"use client";

import {
  formatDateInZone,
  formatDayInZone,
  formatTimeInZone,
} from "@domain/timezone/format";
import { IconButton, IconTile } from "@ui/ds";
import { CalendarClock, X } from "lucide-react";

/** A shared meeting link, said in the viewer's own zone. */
export function MeetingBanner({
  at,
  zone,
  city,
  hour12,
  onDismiss,
}: {
  at: string;
  zone: string;
  city: string;
  hour12: boolean;
  onDismiss: () => void;
}) {
  const when = new Date(at);
  return (
    <div
      className="tg-glass-raised rounded-tg-card mb-6 flex items-center gap-3 p-4"
      role="status"
    >
      <IconTile tone="accent">
        <CalendarClock className="tg-icon" aria-hidden="true" />
      </IconTile>
      <p className="text-tg-text m-0 flex-1">
        This shared time is{" "}
        <strong>{formatTimeInZone(when, zone, { hour12 })}</strong> on{" "}
        {formatDayInZone(when, zone)} {formatDateInZone(when, zone)} where you
        are ({city}).
      </p>
      <IconButton label="Dismiss" size="sm" onClick={onDismiss}>
        <X className="tg-icon" aria-hidden="true" />
      </IconButton>
    </div>
  );
}
