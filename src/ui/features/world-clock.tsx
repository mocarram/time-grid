"use client";

import { useDeviceTimezone } from "@app/hooks/use-device-timezone";
import { useLiveTick } from "@app/hooks/use-live-tick";
import { useShareUrl } from "@app/hooks/use-share-url";
import {
  useActiveWorkspace,
  useWorkspaceStore,
} from "@app/hooks/use-workspace";
import { useStores } from "@app/stores/store-context";
import { buildTimezoneData } from "@domain/workspace/operations";
import type { TimezoneData } from "@schemas/timezone";
import { Button, EmptyState, FabCluster } from "@ui/ds";
import { Account } from "@ui/features/account";
import { AddTimezoneDialog } from "@ui/features/add-timezone-dialog";
import { ShareButton } from "@ui/features/share-button";
import { WorldClockSkeleton } from "@ui/features/skeleton";
import { TimeSelector } from "@ui/features/time-selector";
import { TimezoneCard } from "@ui/features/timezone-card";
import { TimezoneGrid } from "@ui/features/timezone-grid";
import { WorkspaceSelector } from "@ui/features/workspace-selector";
import { Globe, RotateCcw } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useDeferredValue, useEffect, useMemo } from "react";

/** 12-hour clock until the settings store lands (Phase 4). */
const HOUR12 = true;

/**
 * The interactive app: workspaces, cards, scrubber and floating actions. The
 * page shell around it (background, header, footer) is rendered on the server
 * in app/page.tsx, so it paints before this hydrates.
 */
export function WorldClock() {
  const workspaceStore = useWorkspaceStore();
  const activeWorkspace = useActiveWorkspace();
  const workspaces = workspaceStore(s => s.workspaces);
  const hydrated = workspaceStore(s => s.hydrated);
  const { timeStateStore } = useStores();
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
  const { generate } = useShareUrl();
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
  const handleRemove = useCallback(
    (id: string) => workspaceStore.getState().removeTimezone(id),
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

  if (!hydrated) return <WorldClockSkeleton />;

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
          <div className="md:shrink-0">
            <Account />
          </div>
        </div>
      </div>

      {reference && (
        <div className="mb-8">
          <TimezoneCard
            timezone={reference}
            instantUtc={instantUtc}
            hour12={HOUR12}
            isReference
          >
            <TimeSelector
              instantUtc={instantUtc}
              zone={reference.timezone}
              city={reference.city}
              hour12={HOUR12}
              onChange={handleTimeChange}
            />
            {isModified && (
              <div className="flex justify-center">
                <Button
                  variant="glass"
                  size="sm"
                  onClick={() => timeStateStore.getState().reset()}
                >
                  <RotateCcw className="tg-icon" aria-hidden="true" />
                  Reset to current time
                </Button>
              </div>
            )}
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
          hour12={HOUR12}
          onReorder={handleReorder}
          onRemove={handleRemove}
          onSetReference={handleSetReference}
        />
      )}

      <FabCluster>
        <ShareButton onShare={() => generate(activeWorkspace)?.url ?? null} />
        <AddTimezoneDialog
          defaultOpen={openAddOnStart}
          existingTimezones={reference ? [reference, ...timezones] : timezones}
          onAdd={handleAdd}
        />
      </FabCluster>
    </>
  );
}
