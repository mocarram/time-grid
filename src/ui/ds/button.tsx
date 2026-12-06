import { Slot } from "@radix-ui/react-slot";
import type { ComponentProps, ReactNode } from "react";

import type { Tone } from "@/design-system";
import { cn } from "@/lib/utils";

type ButtonVariant = "glass" | "cta" | "tinted" | "ghost";
type Size = "sm" | "md" | "lg";

export interface ButtonProps extends ComponentProps<"button"> {
  variant?: ButtonVariant;
  size?: Size;
  /** Semantic colour (design-system Button: glass takes it on hover, tinted always). */
  tone?: Tone;
  /** Render the child element (a link, say) with button styles. */
  asChild?: boolean;
}

/** Design-system Button (design-system/components/Button). */
export function Button({
  variant = "glass",
  size = "md",
  tone,
  asChild,
  className,
  type,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      type={asChild ? undefined : (type ?? "button")}
      data-tone={tone}
      className={cn(
        "tg-btn",
        `tg-btn--${variant}`,
        size !== "md" && `tg-btn--${size}`,
        className
      )}
      {...props}
    />
  );
}

export interface IconButtonProps extends Omit<
  ComponentProps<"button">,
  "aria-label"
> {
  /** Accessible name; required because the button shows only an icon. */
  label: string;
  size?: Size;
  tone?: Tone;
  /** Drag handle: grab cursor, no touch scrolling. */
  grab?: boolean;
  asChild?: boolean;
  children: ReactNode;
}

/** Design-system IconButton (design-system/components/IconButton). */
export function IconButton({
  label,
  size = "md",
  tone,
  grab,
  asChild,
  className,
  type,
  ...props
}: IconButtonProps) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      type={asChild ? undefined : (type ?? "button")}
      aria-label={label}
      title={label}
      data-tone={tone}
      data-grab={grab ? "" : undefined}
      className={cn(
        "tg-icon-btn",
        size !== "md" && `tg-icon-btn--${size}`,
        className
      )}
      {...props}
    />
  );
}

export interface FabProps extends Omit<ComponentProps<"button">, "aria-label"> {
  label: string;
  variant?: "cta" | "share" | "menu";
  mini?: boolean;
}

/** Design-system floating action button (design-system/components/Fab). */
export function Fab({
  label,
  variant,
  mini,
  className,
  type,
  ...props
}: FabProps) {
  return (
    <button
      type={type ?? "button"}
      aria-label={label}
      title={label}
      className={cn(
        "tg-fab",
        variant && `tg-fab--${variant}`,
        mini && "tg-fab--mini",
        className
      )}
      {...props}
    />
  );
}

/** Bottom-right cluster of FABs, clear of the iPhone home indicator. */
export function FabCluster({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("tg-fab-cluster tg-fab-cluster--fixed", className)}
      {...props}
    />
  );
}
