import { type ClassValue, clsx } from "clsx";

/**
 * Join class names. Components pass design-system classes plus a few layout
 * utilities that never conflict, so no tailwind-merge pass is needed.
 */
export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}
