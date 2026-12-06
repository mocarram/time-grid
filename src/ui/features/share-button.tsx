"use client";

import { Check, Share2 } from "lucide-react";
import { useState } from "react";

import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface ShareButtonProps {
  onShare: () => string | null;
}

export function ShareButton({ onShare }: ShareButtonProps) {
  const [copied, setCopied] = useState(false);
  const handle = async () => {
    const url = onShare();
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this URL to share:", url);
    }
  };
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          {/* Design-system FAB (design-system/components/Fab): share is green. */}
          <button
            type="button"
            onClick={handle}
            className="tg-fab tg-fab--share"
            aria-label="Share current view"
          >
            {copied ? (
              <Check className="tg-icon" aria-hidden="true" />
            ) : (
              <Share2 className="tg-icon" aria-hidden="true" />
            )}
          </button>
        </TooltipTrigger>
        <TooltipContent
          side="left"
          className="glass-card border-white/10 bg-slate-900/90 text-white"
        >
          <p className="text-sm font-medium">
            {copied ? "Link copied!" : "Share current view"}
          </p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
