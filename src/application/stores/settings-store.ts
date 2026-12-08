// User preferences, kept on this device (not synced). Validated on read and
// on every change, so a hand-edited or corrupt value falls back to defaults.

import { type Settings, SETTINGS_KEY, SettingsSchema } from "@schemas/settings";
import { create } from "zustand";

export interface SettingsStore extends Settings {
  /** Apply a change; returns false (and changes nothing) when it is invalid. */
  update: (patch: Partial<Omit<Settings, "v">>) => boolean;
  reset: () => void;
}

/** Defaults follow the browser's locale where it says. */
export function defaultSettings(locale?: string): Settings {
  let hour12 = true;
  let weekStartsOn: Settings["weekStartsOn"] = 1;
  try {
    const cycle = new Intl.DateTimeFormat(locale, {
      hour: "numeric",
    }).resolvedOptions().hourCycle;
    hour12 = cycle === "h11" || cycle === "h12";
    const loc = new Intl.Locale(
      locale ?? new Intl.DateTimeFormat().resolvedOptions().locale
    ) as Intl.Locale & {
      getWeekInfo?: () => { firstDay: number };
      weekInfo?: { firstDay: number };
    };
    const firstDay = (loc.getWeekInfo?.() ?? loc.weekInfo)?.firstDay;
    if (firstDay === 7) weekStartsOn = 0;
    else if (firstDay === 6) weekStartsOn = 6;
  } catch {
    // Keep the defaults.
  }
  return {
    v: 1,
    hour12,
    weekStartsOn,
    workStart: 9 * 60,
    workEnd: 17 * 60,
    theme: "midnight",
  };
}

type KeyValue = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function read(storage: KeyValue | null, fallback: Settings): Settings {
  try {
    const raw = storage?.getItem(SETTINGS_KEY);
    if (!raw) return fallback;
    const parsed = SettingsSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : fallback;
  } catch {
    return fallback;
  }
}

export function createSettingsStore(
  storage: KeyValue | null = typeof window === "undefined"
    ? null
    : window.localStorage
) {
  const defaults = defaultSettings();
  const pick = (s: SettingsStore): Settings => ({
    v: 1,
    hour12: s.hour12,
    weekStartsOn: s.weekStartsOn,
    workStart: s.workStart,
    workEnd: s.workEnd,
    theme: s.theme,
  });
  const write = (s: Settings) => {
    try {
      storage?.setItem(SETTINGS_KEY, JSON.stringify(s));
    } catch {
      // Storage full or blocked: the change still applies for this visit.
    }
  };
  const store = create<SettingsStore>((set, get) => ({
    ...read(storage, defaults),
    update: patch => {
      const next = SettingsSchema.safeParse({ ...pick(get()), ...patch, v: 1 });
      if (!next.success) return false;
      set(next.data);
      write(next.data);
      return true;
    },
    reset: () => {
      set(defaults);
      try {
        storage?.removeItem(SETTINGS_KEY);
      } catch {
        // ignore
      }
    },
  }));
  // A change made in another tab (theme, clock) applies here too.
  if (typeof window !== "undefined" && storage === window.localStorage)
    window.addEventListener("storage", e => {
      if (e.key === SETTINGS_KEY) store.setState(read(storage, defaults));
    });
  return store;
}
