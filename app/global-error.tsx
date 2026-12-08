"use client";

import "./globals.css";

import { ErrorScreen } from "@ui/features/error-screen";

// Next.js shows this, in place of the root layout, when the layout itself throws.
export default function GlobalError({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <html lang="en" data-theme="midnight">
      <body className="tg-page">
        <ErrorScreen reset={reset} />
      </body>
    </html>
  );
}
