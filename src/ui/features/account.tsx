"use client";

import { useAuthSync } from "@app/hooks/use-auth-sync";
import { KindeProvider } from "@kinde-oss/kinde-auth-nextjs";

import { AuthButton } from "./auth-button";

/**
 * Sign-in and cloud sync. Kinde wraps only this corner of the page: its
 * provider renders nothing when its config cannot load (offline, or Kinde
 * down), and the clock must keep working then.
 */
export function Account() {
  return (
    <KindeProvider>
      <AccountButton />
    </KindeProvider>
  );
}

function AccountButton() {
  return <AuthButton authSync={useAuthSync()} />;
}
