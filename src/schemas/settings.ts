import { z } from "@schemas/zod";

/** localStorage key. The inline theme script in app/layout.tsx reads it too. */
export const SETTINGS_KEY = "tg:settings:v1";

export const ThemePreferenceSchema = z.enum(["system", "midnight", "daylight"]);
export type ThemePreference = z.infer<typeof ThemePreferenceSchema>;

/** 0 Sunday, 1 Monday, 6 Saturday (as Date#getDay). */
export const WeekStartSchema = z.union([
  z.literal(0),
  z.literal(1),
  z.literal(6),
]);

export const SettingsSchema = z
  .object({
    v: z.literal(1),
    hour12: z.boolean(),
    weekStartsOn: WeekStartSchema,
    /** Default working hours, minutes after midnight. */
    workStart: z
      .number()
      .int()
      .min(0)
      .max(23 * 60),
    workEnd: z
      .number()
      .int()
      .min(60)
      .max(24 * 60),
    theme: ThemePreferenceSchema,
  })
  .strict()
  .refine(s => s.workEnd - s.workStart >= 60, {
    message: "working day must be at least an hour",
    path: ["workEnd"],
  });

export type Settings = z.infer<typeof SettingsSchema>;
