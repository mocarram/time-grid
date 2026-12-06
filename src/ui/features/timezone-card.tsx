"use client";

import { zoneDisplay } from "@domain/timezone/abbreviation";
import { formatCardLabels } from "@domain/timezone/format";
import { formatOffsetGmt, offsetMinutesAt } from "@domain/timezone/offset";
import {
  dayDifference,
  describeOffsetDifference,
  formatOffsetDifference,
  offsetDifferenceMinutes,
} from "@domain/timezone/relative";
import {
  describeOffsetChange,
  nextOffsetChange,
} from "@domain/timezone/transitions";
import type { TimezoneData } from "@schemas/timezone";
import { ConfirmDialog, IconButton, IconTile, Pill } from "@ui/ds";
import {
  AlertTriangle,
  Clock,
  GripVertical,
  House,
  MapPin,
  Trash2,
  X,
} from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface TimezoneCardProps {
  timezone: TimezoneData;
  /** UTC instant to display. The card derives everything from it. */
  instantUtc: string;
  /** The zone this card is compared with (secondary cards). */
  reference?: TimezoneData | null;
  isReference?: boolean;
  isDragging?: boolean;
  hour12?: boolean;
  onRemove?: () => void;
  onSetAsReference?: () => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  dragHandleProps?: Record<string, any>;
  children?: ReactNode;
}

/** Design-system TimezoneCard (design-system/components/TimezoneCard). */
export function TimezoneCard({
  timezone,
  instantUtc,
  reference,
  isReference = false,
  isDragging = false,
  hour12 = true,
  onRemove,
  onSetAsReference,
  dragHandleProps,
  children,
}: TimezoneCardProps) {
  const instant = new Date(instantUtc);
  const zone = timezone.timezone;
  const labels = formatCardLabels(instant, zone, { hour12 });
  const isAbbreviation = timezone.kind === "abbreviation";

  return (
    <div
      role={isReference ? "region" : "listitem"}
      aria-label={isReference ? `${timezone.city}, reference` : timezone.city}
      className={cn(
        "tg-glass-card tg-tz-card",
        isReference && "tg-tz-card--reference",
        isAbbreviation && "tg-tz-card--abbr",
        isDragging && "tg-tz-card--dragging"
      )}
    >
      <div className="tg-tz-card__head">
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="tg-tz-card__place">
            {isAbbreviation ? (
              <Clock className="tg-icon" aria-hidden="true" />
            ) : (
              <MapPin className="tg-icon" aria-hidden="true" />
            )}
            <span className="tg-tz-card__name" title={timezone.city}>
              {timezone.city}
            </span>
            {isAbbreviation && !isReference && (
              <Pill tone="abbr" size="sm">
                TZ
              </Pill>
            )}
          </div>
          {isReference && (
            <Meta
              timezone={timezone}
              instant={instant}
              labels={labels}
              showDate
            />
          )}
        </div>

        <div className="tg-tz-card__actions">
          {isReference ? (
            <IconTile
              tone="accent"
              round
              role="img"
              aria-label="Reference timezone"
            >
              <House className="tg-icon" aria-hidden="true" />
            </IconTile>
          ) : (
            <>
              {dragHandleProps && (
                <IconButton
                  label={`Drag to reorder ${timezone.city}`}
                  size="sm"
                  grab
                  {...dragHandleProps}
                >
                  <GripVertical className="tg-icon" aria-hidden="true" />
                </IconButton>
              )}
              {onSetAsReference && (
                <IconButton
                  label={`Set ${timezone.city} as reference`}
                  size="sm"
                  tone="accent"
                  onClick={onSetAsReference}
                >
                  <House className="tg-icon" aria-hidden="true" />
                </IconButton>
              )}
              {onRemove && (
                <ConfirmDialog
                  trigger={
                    <IconButton
                      label={`Remove ${timezone.city}`}
                      size="sm"
                      tone="danger"
                    >
                      <X className="tg-icon" aria-hidden="true" />
                    </IconButton>
                  }
                  icon={<Trash2 className="tg-icon" aria-hidden="true" />}
                  title="Remove Timezone"
                  description={
                    <>
                      Remove{" "}
                      <strong>
                        {timezone.city}, {timezone.country}
                      </strong>
                      ? You can add it back from search.
                    </>
                  }
                  confirmLabel="Remove"
                  onConfirm={onRemove}
                />
              )}
            </>
          )}
        </div>
      </div>

      <div className="tg-tz-card__time">{labels.time}</div>

      {!isReference && (
        <Meta
          timezone={timezone}
          instant={instant}
          labels={labels}
          reference={reference}
        />
      )}

      {isReference && children}
    </div>
  );
}

function Meta({
  timezone,
  instant,
  labels,
  reference,
  showDate = false,
}: {
  timezone: TimezoneData;
  instant: Date;
  labels: { date: string; day: string };
  reference?: TimezoneData | null;
  showDate?: boolean;
}) {
  const zone = timezone.timezone;
  const display = zoneDisplay(zone, instant);
  const gmt = formatOffsetGmt(offsetMinutesAt(zone, instant));
  const change = nextOffsetChange(zone, instant);
  const changeText = change ? describeOffsetChange(change, zone) : null;
  const diff = reference
    ? offsetDifferenceMinutes(zone, reference.timezone, instant)
    : null;
  const day = reference ? dayDifference(zone, reference.timezone, instant) : 0;

  return (
    <div className="tg-tz-card__meta">
      {reference && diff !== null && (
        <Pill tone="accent" className="tg-tabular">
          <span aria-hidden="true">{formatOffsetDifference(diff)}</span>
          <span className="sr-only">
            {describeOffsetDifference(diff, reference.city)}
          </span>
        </Pill>
      )}
      <Pill>{timezone.country}</Pill>
      <Pill mono title={`${display.description} (${gmt})`}>
        {display.abbreviation}
      </Pill>
      {showDate && <Pill>{labels.date}</Pill>}
      <Pill>{labels.day}</Pill>
      {day !== 0 && (
        <Pill tone="accent">{day > 0 ? "Tomorrow" : "Yesterday"}</Pill>
      )}
      {changeText && (
        <Pill tone="warning" title={changeText.long}>
          <AlertTriangle className="tg-icon" aria-hidden="true" />
          <span aria-hidden="true">{changeText.short}</span>
          <span className="sr-only">{changeText.long}</span>
        </Pill>
      )}
    </div>
  );
}
