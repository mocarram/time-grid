"use client";

import { useAuthSync } from "@app/hooks/use-auth-sync";
import { useIpTimezone } from "@app/hooks/use-ip-timezone";
import { useLiveTick } from "@app/hooks/use-live-tick";
import { useShareUrl } from "@app/hooks/use-share-url";
import {
  useActiveWorkspace,
  useWorkspaceStore,
} from "@app/hooks/use-workspace";
import { useStores } from "@app/stores/store-context";
import { buildTimezoneData } from "@domain/workspace/operations";
import type { TimezoneData } from "@schemas/timezone";
import { AddTimezoneDialog } from "@ui/features/add-timezone-dialog";
import { AuthButton } from "@ui/features/auth-button";
import { ShareButton } from "@ui/features/share-button";
import { WorldClockSkeleton } from "@ui/features/skeleton";
import { TimeSelector } from "@ui/features/time-selector";
import { TimezoneCard } from "@ui/features/timezone-card";
import { TimezoneGrid } from "@ui/features/timezone-grid";
import { WorkspaceSelector } from "@ui/features/workspace-selector";
import { useCallback, useDeferredValue, useEffect, useMemo } from "react";

import { Button } from "@/components/ui/button";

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
  const { data: ipData } = useIpTimezone();
  const authSync = useAuthSync();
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

  // Auto-detect reference timezone for workspaces that don't have one yet.
  useEffect(() => {
    if (!activeWorkspace) return;
    if (activeWorkspace.referenceTimezone) return;
    if (!ipData || ipData.timezone === "UTC") return;
    const detected = buildTimezoneData({
      id: "local",
      city: ipData.city,
      country: ipData.country,
      timezone: ipData.timezone,
    });
    workspaceStore.getState().setReferenceTimezone(detected);
  }, [activeWorkspace, ipData, workspaceStore]);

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
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="lg:flex-1">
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
          <div className="lg:shrink-0">
            <AuthButton authSync={authSync} />
          </div>
        </div>
      </div>

      {reference && (
        <div className="mb-8">
          <TimezoneCard
            timezone={reference}
            instantUtc={instantUtc}
            isReference
          >
            <div className="space-y-6">
              <TimeSelector
                instantUtc={instantUtc}
                zone={reference.timezone}
                onChange={handleTimeChange}
              />
              {isModified && (
                <div className="flex justify-center">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => timeStateStore.getState().reset()}
                    className="glass-button h-8 px-4"
                    title="Reset to current time"
                  >
                    <span className="text-sm font-medium text-slate-400">
                      Reset to current time
                    </span>
                  </Button>
                </div>
              )}
            </div>
          </TimezoneCard>
        </div>
      )}

      <TimezoneGrid
        timezones={timezones}
        instantUtc={gridInstantUtc}
        onReorder={handleReorder}
        onRemove={handleRemove}
        onSetReference={handleSetReference}
      />

      <div className="fixed right-8 bottom-8 z-50 flex flex-row gap-4 sm:flex-col">
        <ShareButton onShare={() => generate(activeWorkspace)?.url ?? null} />
        <AddTimezoneDialog
          existingTimezones={reference ? [reference, ...timezones] : timezones}
          onAdd={handleAdd}
        />
      </div>
    </>
  );
}
