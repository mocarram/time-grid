"use client";

import { StoresProvider } from "@app/stores/store-context";
import { KindeProvider } from "@kinde-oss/kinde-auth-nextjs";
import type { ReactNode } from "react";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <KindeProvider>
      <StoresProvider>{children}</StoresProvider>
    </KindeProvider>
  );
}
