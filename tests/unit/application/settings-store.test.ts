import { createSettingsStore, defaultSettings } from "@app/stores/settings-store";
import { SETTINGS_KEY } from "@schemas/settings";
import { describe, expect, it } from "vitest";

const memory = (initial?: string) => {
  const data = new Map<string, string>(initial ? [[SETTINGS_KEY, initial]] : []);
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
    data,
  };
};

describe("settings store", () => {
  it("follows the locale for defaults", () => {
    expect(defaultSettings("en-US")).toMatchObject({ hour12: true, weekStartsOn: 0, workStart: 540, workEnd: 1020, theme: "midnight" });
    expect(defaultSettings("en-GB")).toMatchObject({ hour12: false, weekStartsOn: 1 });
  });

  it("saves a valid change and reads it back", () => {
    const storage = memory();
    const store = createSettingsStore(storage);
    expect(store.getState().update({ hour12: false, theme: "daylight", workStart: 8 * 60 })).toBe(true);
    const again = createSettingsStore(storage).getState();
    expect(again).toMatchObject({ hour12: false, theme: "daylight", workStart: 480 });
  });

  it("refuses an invalid change and keeps the old values (invalid)", () => {
    const store = createSettingsStore(memory());
    const before = store.getState().workEnd;
    expect(store.getState().update({ workEnd: store.getState().workStart + 30 })).toBe(false);
    expect(store.getState().update({ theme: "neon" as never })).toBe(false);
    expect(store.getState().workEnd).toBe(before);
  });

  it("ignores corrupt or tampered storage (corrupt)", () => {
    for (const raw of ["{not json", JSON.stringify({ v: 1, theme: "midnight", hour12: "yes" }), JSON.stringify({ v: 9 })]) {
      expect(createSettingsStore(memory(raw)).getState().theme).toBe("midnight");
    }
  });

  it("reset clears the stored copy", () => {
    const storage = memory();
    const store = createSettingsStore(storage);
    store.getState().update({ hour12: false });
    store.getState().reset();
    expect(storage.data.has(SETTINGS_KEY)).toBe(false);
  });
});
