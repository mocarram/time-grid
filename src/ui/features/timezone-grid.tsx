"use client";

import {
  type Announcements,
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  type UniqueIdentifier,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";
import type { TimezoneData } from "@schemas/timezone";
import { memo } from "react";

import { SortableTimezoneCard } from "./sortable-timezone-card";

interface TimezoneGridProps {
  timezones: TimezoneData[];
  instantUtc: string;
  reference: TimezoneData | null;
  hour12: boolean;
  onReorder: (from: number, to: number) => void;
  onRemove: (id: string) => void;
  onSetReference: (timezone: TimezoneData) => void;
  onEdit: (timezone: TimezoneData) => void;
  defaultHours: { workStart: number; workEnd: number };
}

/**
 * The secondary cards with drag to reorder.
 *
 * Memoised on purpose: while scrubbing, the page passes a deferred instant
 * (useDeferredValue), so the slider and the reference card update first and
 * this grid re-renders in an interruptible background pass. Without memo the
 * urgent render would re-render every card anyway. Handlers must be stable.
 */
export const TimezoneGrid = memo(function TimezoneGrid({
  timezones,
  instantUtc,
  reference,
  hour12,
  onReorder,
  onRemove,
  onSetReference,
  onEdit,
  defaultHours,
}: TimezoneGridProps) {
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    // Touch: a long press on the handle starts a drag, so a tap never does.
    useSensor(TouchSensor, {
      activationConstraint: { delay: 250, tolerance: 5 },
    }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  if (timezones.length === 0) return null;

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const from = timezones.findIndex(t => t.id === active.id);
    const to = timezones.findIndex(t => t.id === over.id);
    if (from < 0 || to < 0) return;
    onReorder(from, to);
  };

  const cityOf = (id: UniqueIdentifier) =>
    timezones.find(t => t.id === id)?.city ?? "Timezone";
  const position = (id: UniqueIdentifier) =>
    `position ${timezones.findIndex(t => t.id === id) + 1} of ${timezones.length}`;
  const announcements: Announcements = {
    onDragStart: ({ active }) =>
      `Picked up ${cityOf(active.id)}. Use the arrow keys to move it, Space to drop, Escape to cancel.`,
    onDragOver: ({ active, over }) =>
      over
        ? `${cityOf(active.id)} is at ${position(over.id)}.`
        : `${cityOf(active.id)} is outside the grid.`,
    onDragEnd: ({ active, over }) =>
      over
        ? `${cityOf(active.id)} dropped at ${position(over.id)}.`
        : `${cityOf(active.id)} dropped.`,
    onDragCancel: ({ active }) => `Moving ${cityOf(active.id)} cancelled.`,
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
      accessibility={{ announcements }}
    >
      <SortableContext items={timezones} strategy={rectSortingStrategy}>
        <div
          role="list"
          aria-label="Timezones"
          className="mb-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
        >
          {timezones.map(tz => (
            <SortableTimezoneCard
              key={tz.id}
              timezone={tz}
              instantUtc={instantUtc}
              reference={reference}
              hour12={hour12}
              onRemove={() => onRemove(tz.id)}
              onSetAsReference={() => onSetReference(tz)}
              onEdit={() => onEdit(tz)}
              defaultHours={defaultHours}
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
});
