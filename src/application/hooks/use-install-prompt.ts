"use client";

import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export type InstallState =
  /** Chromium offered an install prompt. */
  | { kind: "prompt"; install: () => Promise<boolean> }
  /** iOS Safari: installing is manual (Share, then Add to Home Screen). */
  | { kind: "ios" }
  /** Installed, running as the app, or not installable here. */
  | { kind: "none" };

const isStandalone = () =>
  matchMedia("(display-mode: standalone)").matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

const isIos = () =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

export function useInstallPrompt(): InstallState {
  const [event, setEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [platform, setPlatform] = useState<"ios" | "standalone" | "other">(
    "other"
  );

  useEffect(() => {
    // Read once on the client; the server render has no window.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPlatform(isStandalone() ? "standalone" : isIos() ? "ios" : "other");
    const onPrompt = (e: Event) => {
      e.preventDefault(); // offered from the menu instead of the browser's banner
      setEvent(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setEvent(null);
      setPlatform("standalone");
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (platform === "standalone") return { kind: "none" };
  if (event)
    return {
      kind: "prompt",
      install: async () => {
        await event.prompt();
        const { outcome } = await event.userChoice;
        setEvent(null);
        return outcome === "accepted";
      },
    };
  return platform === "ios" ? { kind: "ios" } : { kind: "none" };
}
