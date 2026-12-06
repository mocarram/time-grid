# Workspace switcher

The header trigger that shows the current workspace and opens a menu to switch, create or manage workspaces.

**Status:** Existing, restyled to tokens.

## Anatomy
Trigger: `tg-trigger` with an Icon tile, `__title` (workspace name), `__sub` (count of timezones), chevron. Menu: `tg-menu` on overlay glass with `__label`, `__item`s (tile, name, count, "Active" pill), `__sep`, then Create Workspace (`data-tone="success"` on the item and its tile, not the green workspace hue) and Manage Workspaces. Workspace tiles use `data-accent`, the hue each person picked.

## What you provide
Workspaces, the active id, `onSwitch`, `onCreate`, `onManage`.

## Accessibility
- Radix DropdownMenu: `aria-haspopup`, `aria-expanded`, arrow keys, typeahead, Escape.
- The active workspace is marked with `aria-current` and the word "Active".

## Do / Don't
- Do keep the timezone count. It tells people which workspace they are in at a glance.
- Don't delete from this menu. Deleting lives in Manage, behind a confirm dialog.

## Source
- Current: `components/workspace-selector.tsx`, `components/manage-workspaces-dialog.tsx`
- Target: same components, reading workspaces from the store
- Preview: static, hand-written from the current markup and styled by `bundle.css` (there is no React bundle yet)
