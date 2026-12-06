import { buildIcs } from "@domain/planner/ics";
import type { Participant, Window } from "@domain/planner/planner";
import { formatTimeInZone } from "@domain/timezone/format";
import type { TimezoneData } from "@schemas/timezone";
import { notify } from "@ui/ds";

/** Save a meeting as an .ics file; the description lists everyone's local time. */
export function downloadIcs(
  slot: Window,
  people: Participant[],
  reference: TimezoneData,
  hour12: boolean
): void {
  const times = people
    .map(
      p =>
        `${p.name}: ${formatTimeInZone(new Date(slot.start), p.zone, { hour12 })}`
    )
    .join("\n");
  const ics = buildIcs({
    uid: `${crypto.randomUUID()}@timegrid`,
    title: "Team meeting",
    start: slot.start,
    end: slot.end,
    description: `Planned in TimeGrid from ${reference.city}.\n${times}`,
  });
  const url = URL.createObjectURL(
    new Blob([ics], { type: "text/calendar;charset=utf-8" })
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = `timegrid-meeting-${new Date(slot.start).toISOString().slice(0, 16).replace(/[-:T]/g, "")}.ics`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  notify({
    tone: "success",
    title: "Calendar event saved",
    description: "Open the file to add it to your calendar.",
  });
}
