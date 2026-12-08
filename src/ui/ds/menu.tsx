"use client";

import * as MenuPrimitive from "@radix-ui/react-dropdown-menu";
import type { ComponentProps } from "react";

import type { Tone } from "@/design-system";
import { cn } from "@/lib/utils";

/**
 * Design-system menu (design-system/components/WorkspaceSwitcher) on Radix.
 * Not modal: a modal menu hides the page from assistive tech while it stays
 * focusable. Arrow keys, Escape and clicking outside work the same.
 */
export function Menu(props: ComponentProps<typeof MenuPrimitive.Root>) {
  return <MenuPrimitive.Root modal={false} {...props} />;
}
export const MenuTrigger = MenuPrimitive.Trigger;

export function MenuContent({
  className,
  sideOffset = 8,
  ...props
}: ComponentProps<typeof MenuPrimitive.Content>) {
  return (
    <MenuPrimitive.Portal>
      <MenuPrimitive.Content
        sideOffset={sideOffset}
        className={cn(
          "tg-glass-overlay tg-menu z-tg-overlay data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0",
          className
        )}
        {...props}
      />
    </MenuPrimitive.Portal>
  );
}

export function MenuLabel({
  className,
  ...props
}: ComponentProps<typeof MenuPrimitive.Label>) {
  return (
    <MenuPrimitive.Label
      className={cn("tg-menu__label", className)}
      {...props}
    />
  );
}

export function MenuSeparator({
  className,
  ...props
}: ComponentProps<typeof MenuPrimitive.Separator>) {
  return (
    <MenuPrimitive.Separator
      className={cn("tg-menu__sep", className)}
      {...props}
    />
  );
}

export function MenuItem({
  tone,
  className,
  ...props
}: ComponentProps<typeof MenuPrimitive.Item> & { tone?: Tone }) {
  return (
    <MenuPrimitive.Item
      data-tone={tone}
      className={cn("tg-menu__item", className)}
      {...props}
    />
  );
}

export const MenuRadioGroup = MenuPrimitive.RadioGroup;

/** A choice of one (menuitemradio). The checked item gets aria-current for styling. */
export function MenuRadioItem({
  className,
  ...props
}: ComponentProps<typeof MenuPrimitive.RadioItem>) {
  return (
    <MenuPrimitive.RadioItem
      className={cn("tg-menu__item", className)}
      {...props}
    />
  );
}
