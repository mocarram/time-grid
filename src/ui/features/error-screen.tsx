"use client";

import { Button } from "@ui/ds";
import { RotateCcw, TriangleAlert } from "lucide-react";

/**
 * Shown when part of the app throws (app/error.tsx) or the whole page does
 * (app/global-error.tsx). Workspaces live in this browser's storage, so
 * reloading is safe and loses nothing.
 */
export function ErrorScreen({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <TriangleAlert
        className="tg-icon tg-icon--lg text-tg-warning-text"
        aria-hidden="true"
      />
      <h1 className="tg-dialog__title m-0">Something went wrong</h1>
      <p className="tg-dialog__body m-0">
        TimeGrid hit an unexpected error. Your workspaces are saved in this
        browser, so trying again or reloading loses nothing.
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <Button variant="tinted" tone="accent" onClick={reset}>
          <RotateCcw className="tg-icon" aria-hidden="true" />
          Try again
        </Button>
        <Button onClick={() => window.location.reload()}>
          Reload the page
        </Button>
      </div>
    </main>
  );
}
