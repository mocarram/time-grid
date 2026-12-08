import { createSettingsStore } from "@app/stores/settings-store";
import { createWorkspaceStore } from "@app/stores/workspace-store";
import { STORAGE_KEYS } from "@config/index";
import { createDefaultWorkspace } from "@domain/workspace/operations";
import { createStorageAdapter } from "@infra/storage/local";
import { SETTINGS_KEY } from "@schemas/settings";

// Another tab writes localStorage; this tab hears it as a storage event.
const fromOtherTab = (key: string, value: unknown) => {
  const newValue = JSON.stringify(value);
  localStorage.setItem(key, newValue);
  window.dispatchEvent(new StorageEvent("storage", { key, newValue }));
};

describe("another tab's changes (conflict)", () => {
  beforeEach(() => localStorage.clear());

  it("replace this tab's workspaces, marked so cloud sync does not upload them again", () => {
    const store = createWorkspaceStore({ storage: createStorageAdapter() });
    store.getState().hydrate();
    const other = createDefaultWorkspace();
    other.name = "Edited elsewhere";
    fromOtherTab(STORAGE_KEYS.v2, {
      v: 2,
      workspaces: [other],
      activeWorkspaceId: other.id,
      updatedAt: new Date().toISOString(),
      deviceId: crypto.randomUUID(),
    });
    expect(store.getState().workspaces.map(w => w.name)).toEqual(["Edited elsewhere"]);
    expect(store.getState().changedElsewhere).toBe(true);
    // The next edit here is this tab's own again.
    store.getState().updateWorkspace(other.id, { name: "Edited here" });
    expect(store.getState().changedElsewhere).toBe(false);
  });

  it("ignore a write that is not valid state (tamper)", () => {
    const store = createWorkspaceStore({ storage: createStorageAdapter() });
    store.getState().hydrate();
    const before = store.getState().workspaces;
    fromOtherTab(STORAGE_KEYS.v2, { v: 2, workspaces: "nope" });
    expect(store.getState().workspaces).toBe(before);
  });

  it("apply settings such as the theme", () => {
    const settings = createSettingsStore();
    fromOtherTab(SETTINGS_KEY, { ...settings.getState(), v: 1, theme: "daylight", update: undefined, reset: undefined });
    expect(settings.getState().theme).toBe("daylight");
  });
});
