"use client";

import { APP_VERSION } from "@config/index";
import { Dialog, DialogContent } from "@ui/ds";
import { CircleHelp } from "lucide-react";
import type { ReactNode } from "react";

interface HelpDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-1">
      <h3 className="tg-field__label m-0">{title}</h3>
      <div className="tg-dialog__body flex flex-col gap-2">{children}</div>
    </section>
  );
}

const KEYS: [string, string][] = [
  ["Tab, Shift+Tab", "Move between controls"],
  ["← →", "Move the time slider 15 minutes"],
  ["Page Up, Page Down", "Move the time slider an hour"],
  ["Home, End", "Jump to the start or end of the day"],
  [
    "Space on a card's handle, then arrows",
    "Reorder cards; Space drops, Escape cancels",
  ],
  [
    "← → on the chosen meeting time",
    "Move it 15 minutes; with Shift, an hour",
  ],
  ["Escape", "Close a dialog or menu"],
];

export function HelpDialog({ open, onOpenChange }: HelpDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="How TimeGrid works"
        wide
        icon={<CircleHelp className="tg-icon" aria-hidden="true" />}
      >
        <div className="flex flex-col gap-5">
          <Section title="The reference card">
            <p className="m-0">
              The large card is your reference. Move its slider or pick a date,
              and every other card shows the same moment in its own city. Make
              any card the reference with its house button. Reset to current
              time brings the clocks back to now.
            </p>
          </Section>
          <Section title="Adding places">
            <p className="m-0">
              Search by city, old name (Bombay) or common short form (NYC), in
              English or the local script, or by zone (Europe/Berlin), UTC or an
              offset such as GMT+5. Abbreviations like PST and CET have their own
              tab.
            </p>
          </Section>
          <Section title="What the pills mean">
            <p className="m-0">
              <strong>+3h</strong> is how far a city is ahead of or behind the
              reference. <strong>Tomorrow</strong> or <strong>Yesterday</strong>{" "}
              means its calendar day differs. <strong>Off hours</strong>,{" "}
              <strong>Night</strong> and <strong>Day off</strong> say the time
              falls outside that city&apos;s working hours.{" "}
              <strong>Clocks go back</strong> or <strong>forward</strong> warns
              that the city changes for daylight saving within a week, so a
              weekly meeting will move for someone.
            </p>
          </Section>
          <Section title="People and working hours">
            <p className="m-0">
              Edit a card (the pencil) to name who works there and set their
              hours and working days. Without them, a card uses the default
              hours from Settings, where you also choose a 12 or 24-hour clock,
              the first day of the week and the theme.
            </p>
          </Section>
          <Section title="Finding a meeting time">
            <p className="m-0">
              Find a meeting time, under the reference card, lays everyone&apos;s
              day side by side. Drag across the hours to choose a time, drag the
              band to move it or its edges to resize it. Each row says whether
              that time is early, late, a day off or night for them, and the best
              times are listed. Send the time to Google Calendar or Outlook,
              download a calendar file, or copy each person&apos;s local time.
            </p>
          </Section>
          <Section title="Workspaces, sharing and backups">
            <p className="m-0">
              Keep separate sets of cities in workspaces. Share view copies a
              link that opens this set and time for anyone, in their own
              timezone. Export saves your workspaces to a file; Import adds
              workspaces from one. Sign in to sync across devices.
            </p>
          </Section>
          <Section title="Privacy and offline use">
            <p className="m-0">
              Your workspaces are stored in this browser, and on our server only
              if you sign in. Searching for places happens on your device;
              nothing you type is sent anywhere. Once loaded, the app works
              offline and can be installed from the menu.
            </p>
          </Section>
          <Section title="Keyboard">
            <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
              {KEYS.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="font-tg-mono text-tg-text">{k}</dt>
                  <dd className="m-0">{v}</dd>
                </div>
              ))}
            </dl>
          </Section>
          <p className="tg-field__hint m-0">
            TimeGrid {APP_VERSION}. Place data from{" "}
            <a
              className="text-tg-accent-text"
              href="https://www.geonames.org/"
              target="_blank"
              rel="noopener noreferrer"
            >
              GeoNames
            </a>{" "}
            (CC BY 4.0). Time zone rules come from your browser.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
