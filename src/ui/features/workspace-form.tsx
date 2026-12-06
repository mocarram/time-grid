"use client";

import {
  LIMITS,
  WORKSPACE_COLOR_NAMES,
  WORKSPACE_COLOR_VALUES,
  type WorkspaceColor,
  type WorkspaceIcon,
} from "@config/index";
import {
  type WorkspaceCreateInput,
  WorkspaceCreateInputSchema,
} from "@schemas/workspace";
import {
  Button,
  ChoiceGroup,
  DialogFooter,
  Field,
  IconTile,
  Input,
  Textarea,
} from "@ui/ds";
import { Check } from "lucide-react";
import { type FormEvent, useState } from "react";

import type { Tone } from "@/design-system";

import { WORKSPACE_ICON_LIST, WorkspaceGlyph } from "./icon-registry";

export interface WorkspaceFormValues {
  name: string;
  description: string;
  color: WorkspaceColor;
  icon: WorkspaceIcon;
}

/** The schema's terse messages, as sentences for the form. */
const MESSAGES: Record<string, string> = {
  "name required": "Give the workspace a name.",
  "name too long": `Keep the name to ${LIMITS.workspaceNameMax} characters.`,
  "name has invisible characters": "Remove hidden or direction-changing characters from the name.",
  "description too long": `Keep the description to ${LIMITS.workspaceDescriptionMax} characters.`,
};

/** "Building2" -> "Building": the icon's accessible name. */
const iconName = (icon: string) =>
  icon.replace(/\d+$/, "").replace(/([a-z])([A-Z])/g, "$1 $2");

export const EMPTY_WORKSPACE: WorkspaceFormValues = {
  name: "",
  description: "",
  color: "blue",
  icon: "Users",
};

interface WorkspaceFormProps {
  initial?: WorkspaceFormValues;
  submitLabel: string;
  submitTone?: Tone;
  onSubmit: (input: WorkspaceCreateInput) => void;
  onCancel: () => void;
}

/** Name, description, colour and icon, validated with the workspace schema. */
export function WorkspaceForm({
  initial = EMPTY_WORKSPACE,
  submitLabel,
  submitTone = "accent",
  onSubmit,
  onCancel,
}: WorkspaceFormProps) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<
    Partial<Record<keyof WorkspaceFormValues, string>>
  >({});
  const set = <K extends keyof WorkspaceFormValues>(
    key: K,
    value: WorkspaceFormValues[K]
  ) => setValues(v => ({ ...v, [key]: value }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = WorkspaceCreateInputSchema.safeParse({
      name: values.name,
      description: values.description.trim() || undefined,
      color: values.color,
      icon: values.icon,
    });
    if (!parsed.success) {
      const next: typeof errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof WorkspaceFormValues;
        next[key] ??= MESSAGES[issue.message] ?? issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    onSubmit(parsed.data);
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <Field label="Name" error={errors.name}>
        {({ id, describedBy, invalid }) => (
          <Input
            id={id}
            value={values.name}
            onChange={e => set("name", e.target.value)}
            placeholder="e.g. Product team"
            maxLength={LIMITS.workspaceNameMax}
            autoComplete="off"
            required
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
          />
        )}
      </Field>
      <Field label="Description (optional)" error={errors.description}>
        {({ id, describedBy, invalid }) => (
          <Textarea
            id={id}
            value={values.description}
            onChange={e => set("description", e.target.value)}
            rows={2}
            maxLength={LIMITS.workspaceDescriptionMax}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
          />
        )}
      </Field>
      <ChoiceGroup
        label="Colour"
        value={values.color}
        options={WORKSPACE_COLOR_VALUES}
        onChange={c => set("color", c)}
        optionLabel={c => WORKSPACE_COLOR_NAMES[c]}
        renderOption={(c, selected) => (
          <IconTile accent={c}>
            {selected ? (
              <Check className="tg-icon" aria-hidden="true" />
            ) : (
              <span className="tg-icon" />
            )}
          </IconTile>
        )}
      />
      <ChoiceGroup
        label="Icon"
        value={values.icon}
        options={WORKSPACE_ICON_LIST}
        onChange={i => set("icon", i)}
        optionLabel={iconName}
        renderOption={(i, selected) => (
          <IconTile accent={selected ? values.color : undefined}>
            <WorkspaceGlyph name={i} className="tg-icon" aria-hidden="true" />
          </IconTile>
        )}
      />
      <DialogFooter className="mt-2">
        <Button variant="glass" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" variant="tinted" tone={submitTone}>
          {submitLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}
