"use client";

import { useStores } from "@app/stores/store-context";
import type { ThemePreference } from "@schemas/settings";
import {
  Button,
  ChoiceGroup,
  Dialog,
  DialogContent,
  DialogFooter,
  Field,
} from "@ui/ds";
import { Settings as SettingsIcon } from "lucide-react";

const HOURS = Array.from({ length: 25 }, (_, h) => h);
const hourLabel = (h: number, hour12: boolean) => {
  if (!hour12) return `${String(h).padStart(2, "0")}:00`;
  if (h === 0 || h === 24) return "12 AM (midnight)";
  if (h === 12) return "12 PM (noon)";
  return h < 12 ? `${h} AM` : `${h - 12} PM`;
};

const CLOCKS = ["12", "24"] as const;
const WEEK_STARTS = ["1", "0", "6"] as const;
const WEEK_NAMES: Record<(typeof WEEK_STARTS)[number], string> = {
  "0": "Sunday",
  "1": "Monday",
  "6": "Saturday",
};
const THEMES = ["midnight", "daylight", "system"] as const;
const THEME_NAMES: Record<ThemePreference, string> = {
  midnight: "Dark",
  daylight: "Light",
  system: "System",
};

interface SettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Device preferences. Each change applies at once; nothing to save. */
export function SettingsDialog({ open, onOpenChange }: SettingsDialogProps) {
  const { settingsStore } = useStores();
  const s = settingsStore();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="Settings"
        icon={<SettingsIcon className="tg-icon" aria-hidden="true" />}
        description="Saved on this device. Changes apply straight away."
      >
        <div className="flex flex-col gap-5">
          <ChoiceGroup
            label="Clock"
            segmented
            value={s.hour12 ? "12" : "24"}
            options={CLOCKS}
            optionLabel={c => (c === "12" ? "12-hour" : "24-hour")}
            onChange={c => s.update({ hour12: c === "12" })}
          />
          <ChoiceGroup
            label="Week starts on"
            segmented
            value={String(s.weekStartsOn) as (typeof WEEK_STARTS)[number]}
            options={WEEK_STARTS}
            optionLabel={d => WEEK_NAMES[d]}
            onChange={d => s.update({ weekStartsOn: Number(d) as 0 | 1 | 6 })}
          />
          <ChoiceGroup
            label="Theme"
            segmented
            value={s.theme}
            options={THEMES}
            optionLabel={t => THEME_NAMES[t]}
            onChange={t => s.update({ theme: t })}
          />
          <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
            <legend className="tg-field__label mb-2 p-0">Working hours</legend>
            <div className="grid grid-cols-2 gap-3">
              <Field label="From">
                {({ id }) => (
                  <select
                    id={id}
                    className="tg-input"
                    value={s.workStart / 60}
                    onChange={e =>
                      s.update({ workStart: Number(e.target.value) * 60 })
                    }
                  >
                    {HOURS.slice(0, 24).map(h => (
                      <option
                        key={h}
                        value={h}
                        disabled={h * 60 > s.workEnd - 60}
                      >
                        {hourLabel(h, s.hour12)}
                      </option>
                    ))}
                  </select>
                )}
              </Field>
              <Field label="To">
                {({ id }) => (
                  <select
                    id={id}
                    className="tg-input"
                    value={s.workEnd / 60}
                    onChange={e =>
                      s.update({ workEnd: Number(e.target.value) * 60 })
                    }
                  >
                    {HOURS.slice(1).map(h => (
                      <option
                        key={h}
                        value={h}
                        disabled={h * 60 < s.workStart + 60}
                      >
                        {hourLabel(h, s.hour12)}
                      </option>
                    ))}
                  </select>
                )}
              </Field>
            </div>
            <p className="tg-field__hint m-0">
              Shaded on the time slider; the meeting planner starts from them.
            </p>
          </fieldset>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => s.reset()}>
            Reset to defaults
          </Button>
          <Button
            variant="tinted"
            tone="accent"
            onClick={() => onOpenChange(false)}
          >
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
