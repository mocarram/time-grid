"use client";

import type { TimezoneData, TimezoneDetails } from "@schemas/timezone";
import {
  Button,
  Dialog,
  DialogContent,
  DialogFooter,
  Field,
  Input,
} from "@ui/ds";
import { UserRound } from "lucide-react";
import { useState } from "react";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

const hourOptions = (from: number, to: number, hour12: boolean) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i).map(h => ({
    value: h,
    label: hour12
      ? (h % 12 === 0 ? 12 : h % 12) + (h < 12 || h === 24 ? " AM" : " PM")
      : `${String(h).padStart(2, "0")}:00`,
  }));

interface Props {
  timezone: TimezoneData | null;
  defaults: { workStart: number; workEnd: number };
  hour12: boolean;
  onSave: (id: string, details: TimezoneDetails) => boolean;
  onClose: () => void;
}

/** Who is in this city and when they work: used by the meeting planner. */
export function TimezoneDetailsDialog({
  timezone,
  defaults,
  hour12,
  onSave,
  onClose,
}: Props) {
  return (
    <Dialog open={!!timezone} onOpenChange={o => !o && onClose()}>
      {timezone && (
        <DialogContent
          title={`${timezone.city}: person and hours`}
          icon={<UserRound className="tg-icon" aria-hidden="true" />}
          description="The meeting planner uses these. Leave them as they are to use your default working hours."
        >
          <DetailsForm
            key={timezone.id}
            timezone={timezone}
            defaults={defaults}
            hour12={hour12}
            onSave={onSave}
            onClose={onClose}
          />
        </DialogContent>
      )}
    </Dialog>
  );
}

function DetailsForm({
  timezone,
  defaults,
  hour12,
  onSave,
  onClose,
}: Props & { timezone: TimezoneData }) {
  const [label, setLabel] = useState(timezone.label ?? "");
  const [start, setStart] = useState(
    (timezone.workStart ?? defaults.workStart) / 60
  );
  const [end, setEnd] = useState((timezone.workEnd ?? defaults.workEnd) / 60);
  const [days, setDays] = useState<number[]>([
    ...(timezone.workDays ?? [1, 2, 3, 4, 5]),
  ]);
  const [error, setError] = useState<string | undefined>();

  const save = () => {
    if (days.length === 0) return setError("Pick at least one working day.");
    if (
      onSave(timezone.id, {
        label,
        workStart: start * 60,
        workEnd: end * 60,
        workDays: days,
      })
    )
      onClose();
    else
      setError("Check the name: it may be too long or hold hidden characters.");
  };

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={e => {
        e.preventDefault();
        save();
      }}
    >
      <Field
        label="Name (optional)"
        hint="Who works from here, for example Priya."
        error={error}
      >
        {({ id, describedBy, invalid }) => (
          <Input
            id={id}
            value={label}
            maxLength={40}
            autoComplete="off"
            onChange={e => setLabel(e.target.value)}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
          />
        )}
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Works from">
          {({ id }) => (
            <select
              id={id}
              className="tg-input"
              value={start}
              onChange={e => setStart(Number(e.target.value))}
            >
              {hourOptions(0, 23, hour12).map(o => (
                <option
                  key={o.value}
                  value={o.value}
                  disabled={o.value > end - 1}
                >
                  {o.label}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Until">
          {({ id }) => (
            <select
              id={id}
              className="tg-input"
              value={end}
              onChange={e => setEnd(Number(e.target.value))}
            >
              {hourOptions(1, 24, hour12).map(o => (
                <option
                  key={o.value}
                  value={o.value}
                  disabled={o.value < start + 1}
                >
                  {o.label}
                </option>
              ))}
            </select>
          )}
        </Field>
      </div>
      <fieldset className="m-0 border-0 p-0">
        <legend className="tg-field__label mb-2 p-0">Working days</legend>
        <div className="tg-tabs">
          {DAY_ORDER.map(d => (
            <button
              key={d}
              type="button"
              className="tg-tab"
              aria-pressed={days.includes(d)}
              onClick={() =>
                setDays(cur =>
                  cur.includes(d) ? cur.filter(x => x !== d) : [...cur, d]
                )
              }
            >
              {DAY_NAMES[d]}
            </button>
          ))}
        </div>
      </fieldset>
      <DialogFooter>
        <Button variant="glass" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" variant="tinted" tone="accent">
          Save
        </Button>
      </DialogFooter>
    </form>
  );
}
