"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { TimezoneData } from "@schemas/timezone";

import { TimezoneCard } from "./timezone-card";

interface SortableTimezoneCardProps {
  timezone: TimezoneData;
  instantUtc: string;
  reference: TimezoneData | null;
  hour12: boolean;
  onRemove: () => void;
  onSetAsReference: () => void;
  onEdit: () => void;
  defaultHours: { workStart: number; workEnd: number };
}

export function SortableTimezoneCard({
  timezone,
  instantUtc,
  reference,
  hour12,
  onRemove,
  onSetAsReference,
  onEdit,
  defaultHours,
}: SortableTimezoneCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: timezone.id,
  });

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition: isDragging ? "none" : transition,
      }}
      role="none"
      className={isDragging ? "z-tg-fab relative" : "relative"}
    >
      <TimezoneCard
        timezone={timezone}
        instantUtc={instantUtc}
        reference={reference}
        hour12={hour12}
        isDragging={isDragging}
        onRemove={onRemove}
        onSetAsReference={onSetAsReference}
        onEdit={onEdit}
        defaultHours={defaultHours}
        // The handle, not the whole card, is the keyboard and pointer control.
        dragHandleProps={{ ...attributes, ...listeners }}
      />
    </div>
  );
}
