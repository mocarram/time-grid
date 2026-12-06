"use client";

import { Fab } from "@ui/ds";
import { Check, Share2 } from "lucide-react";
import { useEffect, useState } from "react";

interface ShareButtonProps {
  onShare: () => string | null;
}

/** Copies a link to the current view. The result is announced, not shown in a tooltip. */
export function ShareButton({ onShare }: ShareButtonProps) {
  const [status, setStatus] = useState<"idle" | "copied">("idle");

  useEffect(() => {
    if (status !== "copied") return;
    const t = setTimeout(() => setStatus("idle"), 2000);
    return () => clearTimeout(t);
  }, [status]);

  const share = async () => {
    const url = onShare();
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setStatus("copied");
    } catch {
      window.prompt("Copy this link to share the current view:", url);
    }
  };

  return (
    <>
      <Fab
        label="Share current view"
        variant="share"
        onClick={() => void share()}
      >
        {status === "copied" ? (
          <Check className="tg-icon" aria-hidden="true" />
        ) : (
          <Share2 className="tg-icon" aria-hidden="true" />
        )}
      </Fab>
      <span role="status" className="sr-only">
        {status === "copied" ? "Link copied to the clipboard" : ""}
      </span>
    </>
  );
}
