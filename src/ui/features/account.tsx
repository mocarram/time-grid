"use client";

import { useAuthSync } from "@app/hooks/use-auth-sync";
import { STORAGE_KEYS } from "@config/index";
import { KindeProvider } from "@kinde-oss/kinde-auth-nextjs";
import { useEffect, useState } from "react";

import { AuthButton, SignInLink } from "./auth-button";

const hasHint = () => {
  try {
    return localStorage.getItem(STORAGE_KEYS.signedInHint) === "1";
  } catch {
    return false;
  }
};

/**
 * Sign-in and cloud sync. Kinde wraps only this corner of the page: its
 * provider renders nothing when its config cannot load (offline, or Kinde
 * down), and the clock must keep working then.
 *
 * Kinde's session check answers 401 to anyone signed out, which browsers log
 * as an error on every visit. So only a device that has signed in before
 * asks; everyone else gets the sign-in link straight away.
 */
export function Account() {
  // This corner renders in the browser only (the page shows a skeleton until
  // the saved state has loaded), so localStorage can be read here.
  const [maybeSignedIn] = useState(hasHint);
  if (!maybeSignedIn) return <SignInLink />;
  return (
    <KindeProvider>
      <AccountButton />
    </KindeProvider>
  );
}

function AccountButton() {
  const authSync = useAuthSync();
  const signedOut = !authSync.isAuthLoading && !authSync.isAuthenticated;
  // Signed out after all (logged out, session expired): skip the check next time.
  useEffect(() => {
    if (signedOut) {
      try {
        localStorage.removeItem(STORAGE_KEYS.signedInHint);
      } catch {
        // ignore
      }
    }
  }, [signedOut]);
  return <AuthButton authSync={authSync} />;
}
