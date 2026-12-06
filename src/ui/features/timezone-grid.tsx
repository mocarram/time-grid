"use client";

import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  type DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";
import type { TimezoneData } from "@schemas/timezone";
import { memo, useState } from "react";

import { SortableTimezoneCard } from "./sortable-timezone-card";

interface TimezoneGridProps {
  timezones: TimezoneData[];
  instantUtc: string;
  onReorder: (from: number, to: number) => void;
  onRemove: (id: string) => void;
  onSetReference: (timezone: TimezoneData) => void;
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
  onReorder,
  onRemove,
  onSetReference,
}: TimezoneGridProps) {
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  if (timezones.length === 0) return null;

  const handleDragStart = (event: DragStartEvent) =>
    setActiveDragId(String(event.active.id));
  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveDragId(null);
    if (!over || active.id === over.id) return;
    const from = timezones.findIndex(t => t.id === active.id);
    const to = timezones.findIndex(t => t.id === over.id);
    if (from < 0 || to < 0) return;
    onReorder(from, to);
  };

  return (
    <>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <SortableContext items={timezones} strategy={rectSortingStrategy}>
          <div
            role="list"
            aria-label="Timezone grid"
            className="mb-12 grid grid-cols-1 gap-6 lg:grid-cols-2 xl:grid-cols-3"
          >
            {timezones.map(tz => (
              <SortableTimezoneCard
                key={tz.id}
                timezone={tz}
                instantUtc={instantUtc}
                onRemove={() => onRemove(tz.id)}
                onSetAsReference={() => onSetReference(tz)}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>

      {activeDragId && (
        <span className="sr-only" aria-live="polite">
          Dragging
        </span>
      )}
    </>
  );
});
