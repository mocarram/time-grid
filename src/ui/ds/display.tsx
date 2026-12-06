import type { ComponentProps, ElementType, ReactNode } from "react";

import type { Tone, WorkspaceHue } from "@/design-system";
import { cn } from "@/lib/utils";

export interface PillProps extends ComponentProps<"span"> {
  tone?: Tone;
  mono?: boolean;
  size?: "md" | "sm" | "micro";
}

/** Design-system Pill (design-system/components/Pill). */
export function Pill({
  tone,
  mono,
  size = "md",
  className,
  ...props
}: PillProps) {
  return (
    <span
      data-tone={tone}
      className={cn(
        "tg-pill",
        mono && "tg-pill--mono",
        size !== "md" && `tg-pill--${size}`,
        className
      )}
      {...props}
    />
  );
}

export interface IconTileProps extends ComponentProps<"span"> {
  /** A workspace's own hue. */
  accent?: WorkspaceHue;
  /** Meaning (signed in, success, offline). Never combine with accent. */
  tone?: Tone;
  large?: boolean;
  round?: boolean;
}

/** Design-system IconTile (design-system/components/IconTile). */
export function IconTile({
  accent,
  tone,
  large,
  round,
  className,
  ...props
}: IconTileProps) {
  return (
    <span
      data-accent={accent}
      data-tone={tone}
      className={cn(
        "tg-icon-tile",
        large && "tg-icon-tile--lg",
        round && "tg-icon-tile--round",
        className
      )}
      {...props}
    />
  );
}

type GlassLevel = "card" | "raised" | "control" | "overlay";

export interface GlassProps extends ComponentProps<"div"> {
  level?: GlassLevel;
  as?: ElementType;
}

/** A design-system glass surface (design-system/components/GlassSurface). */
// Spelled out so the design-system lint can check every class exists.
const GLASS: Record<GlassLevel, string> = {
  card: "tg-glass-card",
  raised: "tg-glass-raised",
  control: "tg-glass-control",
  overlay: "tg-glass-overlay",
};

export function Glass({
  level = "card",
  as: Comp = "div",
  className,
  ...props
}: GlassProps) {
  return <Comp className={cn(GLASS[level], className)} {...props} />;
}

export interface StatusDotProps {
  state?: "synced" | "pending" | "error";
}

/** Sync state dot. Always paired with words elsewhere. */
export function StatusDot({ state = "synced" }: StatusDotProps) {
  return (
    <span
      className="tg-status-dot"
      data-state={state === "synced" ? undefined : state}
      aria-hidden="true"
    />
  );
}

export interface EmptyStateProps {
  icon: ReactNode;
  children: ReactNode;
  action?: ReactNode;
}

/** Design-system EmptyState (design-system/components/EmptyState). */
export function EmptyState({ icon, children, action }: EmptyStateProps) {
  return (
    <div className="tg-empty">
      {icon}
      <p className="tg-empty__copy">{children}</p>
      {action}
    </div>
  );
}
