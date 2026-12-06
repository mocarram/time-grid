"use client";

import { type KeyboardEvent, type ReactNode, useId } from "react";

import { cn } from "@/lib/utils";

export interface ChoiceGroupProps<T extends string> {
  /** Visible label for the group. */
  label: string;
  value: T;
  options: readonly T[];
  onChange: (value: T) => void;
  /** Name of one option: its accessible name for tiles, its text when segmented. */
  optionLabel: (value: T) => string;
  /** Visible content of an option; defaults to its label. */
  renderOption?: (value: T, selected: boolean) => ReactNode;
  /** Text options in a segmented control (tg-tabs) instead of tiles. */
  segmented?: boolean;
  className?: string;
}

const NEXT: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/**
 * A radio group of swatches, icons or short labels (design-system TextField
 * .tg-choice, or Tabs as a segmented control). One tab stop; arrow keys, Home
 * and End move the choice, as for native radios.
 */
export function ChoiceGroup<T extends string>({
  label,
  value,
  options,
  onChange,
  optionLabel,
  renderOption,
  segmented = false,
  className,
}: ChoiceGroupProps<T>) {
  const labelId = useId();

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const current = Math.max(0, options.indexOf(value));
    let next: number | null = null;
    if (e.key in NEXT) next = (current + NEXT[e.key]! + options.length) % options.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = options.length - 1;
    if (next === null) return;
    e.preventDefault();
    onChange(options[next]!);
    e.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]')[next]?.focus();
  };

  return (
    <div className="tg-field">
      <span className="tg-field__label" id={labelId}>
        {label}
      </span>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        className={cn(segmented ? "tg-tabs" : "flex flex-wrap gap-2", className)}
        onKeyDown={onKeyDown}
      >
        {options.map((option) => {
          const selected = option === value;
          return (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={segmented ? undefined : optionLabel(option)}
              title={segmented ? undefined : optionLabel(option)}
              tabIndex={selected ? 0 : -1}
              className={segmented ? "tg-tab" : "tg-choice"}
              onClick={() => onChange(option)}
            >
              {renderOption ? renderOption(option, selected) : optionLabel(option)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
