"use client";

import { ErrorScreen } from "@ui/features/error-screen";

// Next.js shows this, inside the root layout, when the page throws.
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return <ErrorScreen reset={reset} />;
}
