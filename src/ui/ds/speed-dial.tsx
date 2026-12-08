"use client";

import * as MenuPrimitive from "@radix-ui/react-dropdown-menu";
import { Menu as MenuIcon, X } from "lucide-react";
import { type CSSProperties, type ReactNode, useState } from "react";

import type { Tone } from "@/design-system";

import { Fab } from "./button";

export interface SpeedDialAction {
  id: string;
  label: string;
  icon: ReactNode;
  tone?: Tone;
  onSelect: () => void;
}

/**
 * Design-system SpeedDial (design-system/components/SpeedDial): secondary
 * actions above a menu FAB, labels always visible. Radix DropdownMenu gives
 * it menu semantics, arrow keys, Escape and focus return.
 */
export function SpeedDial({
  actions,
  label = "More actions",
}: {
  actions: SpeedDialAction[];
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {open && <div className="tg-scrim-light" aria-hidden="true" />}
      <MenuPrimitive.Root open={open} onOpenChange={setOpen} modal={false}>
        <MenuPrimitive.Trigger asChild>
          <Fab label={open ? "Close actions" : label} variant="menu">
            {open ? (
              <X className="tg-icon" aria-hidden="true" />
            ) : (
              <MenuIcon className="tg-icon" aria-hidden="true" />
            )}
          </Fab>
        </MenuPrimitive.Trigger>
        <MenuPrimitive.Portal>
          <MenuPrimitive.Content
            side="top"
            align="end"
            sideOffset={16}
            loop
            // Named "Actions", not after the trigger, whose name changes to
            // "Close actions" while the menu is open.
            aria-label="Actions"
            aria-labelledby={undefined}
            className="tg-speed-dial z-tg-overlay outline-none"
          >
            {actions.map((a, i) => (
              <MenuPrimitive.Item
                key={a.id}
                className="tg-speed-dial__item"
                data-tone={a.tone}
                // Items nearest the button appear first.
                style={
                  { "--dial-index": actions.length - 1 - i } as CSSProperties
                }
                onSelect={a.onSelect}
              >
                <span className="tg-speed-dial__label">{a.label}</span>
                <span className="tg-fab tg-fab--mini" aria-hidden="true">
                  {a.icon}
                </span>
              </MenuPrimitive.Item>
            ))}
          </MenuPrimitive.Content>
        </MenuPrimitive.Portal>
      </MenuPrimitive.Root>
    </>
  );
}
