"use client";

import { type KeyboardEvent, type ReactNode, useId } from "react";

import { cn } from "@/lib/utils";

export interface ChoiceGroupProps<T extends string> {
  /** Visible label for the group. */
  label: string;
  value: T;
  options: readonly T[];
  onChange: (value: T) => void;
  /** Accessible name of one option (the options show only a swatch or icon). */
  optionLabel: (value: T) => string;
  renderOption: (value: T, selected: boolean) => ReactNode;
  className?: string;
}

const NEXT: Record<string, number> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
};

/**
 * A radio group of swatches or icons (design-system TextField, .tg-choice).
 * One tab stop; arrow keys, Home and End move the choice, as for native radios.
 */
export function ChoiceGroup<T extends string>({
  label,
  value,
  options,
  onChange,
  optionLabel,
  renderOption,
  className,
}: ChoiceGroupProps<T>) {
  const labelId = useId();

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const current = Math.max(0, options.indexOf(value));
    let next: number | null = null;
    if (e.key in NEXT)
      next = (current + NEXT[e.key]! + options.length) % options.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = options.length - 1;
    if (next === null) return;
    e.preventDefault();
    onChange(options[next]!);
    e.currentTarget
      .querySelectorAll<HTMLElement>('[role="radio"]')
      [next]?.focus();
  };

  return (
    <div className="tg-field">
      <span className="tg-field__label" id={labelId}>
        {label}
      </span>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        className={cn("flex flex-wrap gap-2", className)}
        onKeyDown={onKeyDown}
      >
        {options.map(option => {
          const selected = option === value;
          return (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={optionLabel(option)}
              title={optionLabel(option)}
              tabIndex={selected ? 0 : -1}
              className="tg-choice"
              onClick={() => onChange(option)}
            >
              {renderOption(option, selected)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
