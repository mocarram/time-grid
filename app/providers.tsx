"use client";

import { useServiceWorker } from "@app/hooks/use-service-worker";
import { StoresProvider } from "@app/stores/store-context";
import { preloadAddPanel } from "@ui/features/add-timezone-dialog";
import { AppChrome, reportStoreError } from "@ui/features/app-chrome";
import { preloadCalendar } from "@ui/features/time-selector";
import type { ReactNode } from "react";

// Code that loads on demand, fetched once the app is installed for offline
// use, so the Add dialog and the date picker open without a connection.
const warmOfflineCode = () => {
  preloadAddPanel();
  preloadCalendar();
};

export function Providers({ children }: { children: ReactNode }) {
  useServiceWorker(warmOfflineCode);
  return (
    <StoresProvider onError={reportStoreError}>
      {children}
      <AppChrome />
    </StoresProvider>
  );
}
