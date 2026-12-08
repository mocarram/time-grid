"use client";

import { useDeviceTimezone } from "@app/hooks/use-device-timezone";
import { useLiveTick } from "@app/hooks/use-live-tick";
import { useShareUrl } from "@app/hooks/use-share-url";
import {
  useActiveWorkspace,
  useWorkspaceStore,
} from "@app/hooks/use-workspace";
import { useStores } from "@app/stores/store-context";
import { LIMITS } from "@config/index";
import { buildTimezoneData } from "@domain/workspace/operations";
import type { TimezoneData } from "@schemas/timezone";
import { Button, EmptyState, FabCluster, notify } from "@ui/ds";
import { Account } from "@ui/features/account";
import { AddTimezoneDialog } from "@ui/features/add-timezone-dialog";
import { AppMenu } from "@ui/features/app-menu";
import { MeetingBanner } from "@ui/features/meeting-banner";
import {
  PlannerDialog,
  preloadPlanner,
} from "@ui/features/planner/planner-dialog";
import { copyShareLink } from "@ui/features/share";
import { WorldClockSkeleton } from "@ui/features/skeleton";
import { TimeSelector } from "@ui/features/time-selector";
import { TimezoneCard } from "@ui/features/timezone-card";
import { TimezoneGrid } from "@ui/features/timezone-grid";
import { WorkspaceSelector } from "@ui/features/workspace-selector";
import { CalendarClock, Globe, RotateCcw } from "lucide-react";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useShallow } from "zustand/react/shallow";

const TimezoneDetailsDialog = dynamic(
  () =>
    import("@ui/features/timezone-details-dialog").then(
      m => m.TimezoneDetailsDialog
    ),
  { ssr: false }
);

/**
 * The interactive app: workspaces, cards, scrubber and floating actions. The
 * page shell around it (background, header, footer) is rendered on the server
 * in app/page.tsx, so it paints before this hydrates.
 */
export function WorldClock({ signIn }: { signIn: boolean }) {
  const workspaceStore = useWorkspaceStore();
  const activeWorkspace = useActiveWorkspace();
  const workspaces = workspaceStore(s => s.workspaces);
  const hydrated = workspaceStore(s => s.hydrated);
  const { timeStateStore, settingsStore } = useStores();
  const settings = settingsStore(
    useShallow(s => ({
      hour12: s.hour12,
      workStart: s.workStart,
      workEnd: s.workEnd,
      weekStartsOn: s.weekStartsOn,
    }))
  );
  const instantUtc = timeStateStore(s => s.instantUtc);
  const isModified = timeStateStore(s => s.isModified);
  const deviceZone = useDeviceTimezone();
  const router = useRouter();
  // The installed app's "Add timezone" shortcut opens /?action=add.
  const openAddOnStart = useSearchParams().get("action") === "add";
  useEffect(() => {
    if (openAddOnStart && hydrated)
      router.replace(window.location.pathname, { scroll: false });
  }, [openAddOnStart, hydrated, router]);
  const { generate, sharedMeetingAt, dismissSharedMeeting } = useShareUrl();
  const [editing, setEditing] = useState<TimezoneData | null>(null);
  // Loaded on first edit, then kept mounted (see app-menu.tsx for why).
  const [editorLoaded, setEditorLoaded] = useState(false);
  const edit = useCallback((tz: TimezoneData) => {
    setEditorLoaded(true);
    setEditing(tz);
  }, []);
  const [plannerOpen, setPlannerOpen] = useState(false);
  // Stable for the memoised grid: changes only with the settings.
  const defaultHours = useMemo(
    () => ({ workStart: settings.workStart, workEnd: settings.workEnd }),
    [settings.workStart, settings.workEnd]
  );
  useLiveTick();

  // The slider and the reference card follow instantUtc at once; the grid of
  // other cards follows a deferred copy, rendered in the background, so
  // scrubbing never waits on a dozen cards.
  const gridInstantUtc = useDeferredValue(instantUtc);

  // Stable handlers, so the memoised grid can skip renders.
  const handleReorder = useCallback(
    (from: number, to: number) =>
      workspaceStore.getState().reorderTimezones(from, to),
    [workspaceStore]
  );
  // Removing is instant and undoable, not confirmed.
  const handleRemove = useCallback(
    (id: string) => {
      const store = workspaceStore.getState();
      const list =
        store.workspaces.find(w => w.id === store.activeWorkspaceId)
          ?.timezones ?? [];
      const index = list.findIndex(t => t.id === id);
      const removed = list[index];
      if (!removed || !store.removeTimezone(id)) return;
      notify({
        title: `Removed ${removed.city}`,
        action: {
          label: "Undo",
          onSelect: () =>
            workspaceStore.getState().restoreTimezone(removed, index),
        },
      });
    },
    [workspaceStore]
  );
  const handleSetReference = useCallback(
    (tz: TimezoneData) => workspaceStore.getState().setReferenceTimezone(tz),
    [workspaceStore]
  );

  // A workspace without a reference starts from the device's own zone (UTC
  // when the browser will not say). Never overrides one the user chose.
  useEffect(() => {
    if (!activeWorkspace || activeWorkspace.referenceTimezone || !deviceZone)
      return;
    workspaceStore
      .getState()
      .setReferenceTimezone(buildTimezoneData({ id: "local", ...deviceZone }));
  }, [activeWorkspace, deviceZone, workspaceStore]);

  const reference = activeWorkspace?.referenceTimezone ?? null;
  const timezones = useMemo(
    () => activeWorkspace?.timezones ?? [],
    [activeWorkspace]
  );

  // A first visit waits for the device zone, so the page renders once with its
  // reference card instead of an empty state that then jumps.
  // (The effect above sets the reference as soon as the zone is known.)
  if (!hydrated || (activeWorkspace && !activeWorkspace.referenceTimezone))
    return <WorldClockSkeleton />;

  const handleAdd = (tz: TimezoneData) =>
    workspaceStore.getState().addTimezone(tz);
  const handleTimeChange = (next: string) =>
    timeStateStore.getState().setInstantUtc(next, true);

  return (
    <>
      <div className="mb-8 flex flex-col gap-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="md:flex-1">
            <WorkspaceSelector
              workspaces={workspaces}
              activeWorkspace={activeWorkspace}
              onSelect={id => workspaceStore.getState().setActiveWorkspace(id)}
              onCreate={input =>
                workspaceStore.getState().createWorkspace(input)
              }
              onUpdate={(id, updates) =>
                void workspaceStore.getState().updateWorkspace(id, updates)
              }
              onDelete={id =>
                void workspaceStore.getState().deleteWorkspace(id)
              }
            />
          </div>
          {signIn && (
            <div className="md:shrink-0">
              <Account />
            </div>
          )}
        </div>
      </div>

      {sharedMeetingAt && deviceZone && (
        <MeetingBanner
          at={sharedMeetingAt}
          zone={deviceZone.timezone}
          city={deviceZone.city}
          hour12={settings.hour12}
          onDismiss={dismissSharedMeeting}
        />
      )}

      {reference && (
        <div className="mb-8">
          <TimezoneCard
            timezone={reference}
            instantUtc={instantUtc}
            hour12={settings.hour12}
            defaultHours={defaultHours}
            onEdit={() => edit(reference)}
            isReference
          >
            <TimeSelector
              instantUtc={instantUtc}
              zone={reference.timezone}
              city={reference.city}
              hour12={settings.hour12}
              workStart={settings.workStart}
              workEnd={settings.workEnd}
              weekStartsOn={settings.weekStartsOn}
              onChange={handleTimeChange}
            />
            <div className="flex flex-wrap justify-center gap-2">
              {timezones.length > 0 && (
                <Button
                  variant="tinted"
                  tone="accent"
                  size="sm"
                  onPointerEnter={preloadPlanner}
                  onFocus={preloadPlanner}
                  onClick={() => setPlannerOpen(true)}
                >
                  <CalendarClock className="tg-icon" aria-hidden="true" />
                  Find a meeting time
                </Button>
              )}
              {isModified && (
                <Button
                  variant="glass"
                  size="sm"
                  onClick={() => timeStateStore.getState().reset()}
                >
                  <RotateCcw className="tg-icon" aria-hidden="true" />
                  Reset to current time
                </Button>
              )}
            </div>
          </TimezoneCard>
        </div>
      )}

      {timezones.length === 0 ? (
        <EmptyState
          icon={<Globe className="tg-icon tg-icon--xl" aria-hidden="true" />}
        >
          Add the cities your team works from. Their times follow the reference
          above as you move the slider.
        </EmptyState>
      ) : (
        <TimezoneGrid
          timezones={timezones}
          instantUtc={gridInstantUtc}
          reference={reference}
          hour12={settings.hour12}
          onReorder={handleReorder}
          onRemove={handleRemove}
          onSetReference={handleSetReference}
          onEdit={edit}
          defaultHours={defaultHours}
        />
      )}

      {editorLoaded && (
        <TimezoneDetailsDialog
          timezone={editing}
          defaults={defaultHours}
          hour12={settings.hour12}
          onSave={(id, details) =>
            workspaceStore.getState().updateTimezoneDetails(id, details)
          }
          onClose={() => setEditing(null)}
        />
      )}
      {reference && (
        <PlannerDialog
          open={plannerOpen}
          onOpenChange={setPlannerOpen}
          reference={reference}
          timezones={timezones}
          instantUtc={instantUtc}
          hour12={settings.hour12}
          defaults={defaultHours}
          onPick={at => timeStateStore.getState().setInstantUtc(at, true)}
          onCopyLink={at =>
            void copyShareLink(generate(activeWorkspace, at)?.url ?? null)
          }
        />
      )}

      <FabCluster>
        <AppMenu onShare={() => generate(activeWorkspace)?.url ?? null} />
        <AddTimezoneDialog
          defaultOpen={openAddOnStart}
          existingTimezones={reference ? [reference, ...timezones] : timezones}
          full={timezones.length >= LIMITS.timezonesPerWorkspaceMax}
          onAdd={handleAdd}
        />
      </FabCluster>
    </>
  );
}
