import { type ComponentProps, type ReactNode, useId } from "react";

import { cn } from "@/lib/utils";

export interface FieldProps {
  label: string;
  hint?: string;
  error?: string;
  className?: string;
  /** Render the control; receives the ids it must use. */
  children: (ids: {
    id: string;
    describedBy: string | undefined;
    invalid: boolean;
  }) => ReactNode;
}

/** Design-system TextField frame: label, control, hint or error. */
export function Field({ label, hint, error, className, children }: FieldProps) {
  const id = useId();
  const noteId = `${id}-note`;
  return (
    <div className={cn("tg-field", className)}>
      <label className="tg-field__label" htmlFor={id}>
        {label}
      </label>
      {children({
        id,
        describedBy: error || hint ? noteId : undefined,
        invalid: !!error,
      })}
      {error ? (
        <p className="tg-field__error" id={noteId}>
          {error}
        </p>
      ) : hint ? (
        <p className="tg-field__hint" id={noteId}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn("tg-input", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn("tg-input", className)} {...props} />;
}
