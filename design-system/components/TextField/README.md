# Text field

A labelled text input or textarea with an optional hint and an error message.

**Status:** New. Replaces shadcn's Input, Textarea and Label in the workspace dialogs.

## Anatomy
`tg-field` (column, `space-2` gap): `tg-field__label`, the control (`tg-input` on an `input`, `textarea` or `select`), then `tg-field__hint` or `tg-field__error`. The input sits on raised glass, like the search field, with `body` type.

## What you provide
A label (always visible), the value and `onChange`, and an error message when validation fails. Set `aria-invalid="true"` and point `aria-describedby` at the error.

## Accessibility
- Every input has a visible `<label for>`. Placeholders are examples, never the label.
- Errors are text in `danger-text` and announced (`role="alert"` on the error list of a form).
- Focus shows the shared 2px focus ring.

## Do / Don't
- Do validate on submit and keep what the person typed.
- Don't disable the submit button as the only signal that something is missing; say what is missing.

## Source
- App: `Field`, `Input` and `Textarea` in `src/ui/ds/field.tsx`; colour and icon pickers are `ChoiceGroup` in `src/ui/ds/choice.tsx`
- Preview: static markup styled by `bundle.css`
