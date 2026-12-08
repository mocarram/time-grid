"use client";

import { kindAt, toParticipant } from "@domain/planner/planner";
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
import { IconButton, IconTile, Pill } from "@ui/ds";
import {
  AlertTriangle,
  Clock,
  Coffee,
  GripVertical,
  House,
  MapPin,
  Moon,
  Pencil,
  UserRound,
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
  /** Edit the person and working hours for this city. */
  onEdit?: () => void;
  /** Default working hours (Settings), for cards without their own. */
  defaultHours?: { workStart: number; workEnd: number };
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
  onEdit,
  defaultHours,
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
        <div className="tg-tz-card__title">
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
              defaultHours={defaultHours}
            />
          )}
        </div>

        <div className="tg-tz-card__actions">
          {onEdit && (
            <IconButton
              label={`Edit ${timezone.city}: person and hours`}
              size="sm"
              onClick={onEdit}
            >
              <Pencil className="tg-icon" aria-hidden="true" />
            </IconButton>
          )}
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
                <IconButton
                  label={`Remove ${timezone.city}`}
                  size="sm"
                  tone="danger"
                  onClick={onRemove}
                >
                  <X className="tg-icon" aria-hidden="true" />
                </IconButton>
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
          defaultHours={defaultHours}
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
  defaultHours,
}: {
  timezone: TimezoneData;
  instant: Date;
  labels: { date: string; day: string };
  reference?: TimezoneData | null;
  showDate?: boolean;
  defaultHours?: { workStart: number; workEnd: number };
}) {
  const hours = defaultHours
    ? kindAt(toParticipant(timezone, defaultHours), instant)
    : "work";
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
      {timezone.label && (
        <Pill title={timezone.label}>
          <UserRound className="tg-icon" aria-hidden="true" />
          <span className="tg-pill__text">{timezone.label}</span>
        </Pill>
      )}
      {hours !== "work" && (
        <Pill
          title={
            hours === "night"
              ? "Between 10 PM and 7 AM there"
              : hours === "off"
                ? "Not a working day there"
                : "Outside working hours there"
          }
        >
          {hours === "night" ? (
            <Moon className="tg-icon" aria-hidden="true" />
          ) : (
            <Coffee className="tg-icon" aria-hidden="true" />
          )}
          {hours === "night" ? "Night" : hours === "off" ? "Day off" : "Off hours"}
        </Pill>
      )}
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
