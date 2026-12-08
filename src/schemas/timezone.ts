import { LIMITS } from "@config/index";
import { isValidIanaZone } from "@domain/timezone/iana";
import { z } from "@schemas/zod";

import { isSafeText } from "./text";

const TrimmedString = (max: number, label: string) =>
  z
    .string()
    .transform((s) => s.trim())
    .refine((s) => s.length > 0, { message: `${label} required` })
    .refine((s) => s.length <= max, { message: `${label} too long` })
    .refine(isSafeText, { message: `${label} has invisible characters` });

export const IanaZoneSchema = z
  .string()
  .min(1, "timezone required")
  .max(80, "timezone too long")
  .refine(isValidIanaZone, { message: "invalid timezone" });

export const TimezoneKindSchema = z.enum(["city", "abbreviation"]);

/**
 * Who sits in this zone and when they work (meeting planner). All optional:
 * without them the app uses the default working hours from Settings.
 */
export const TimezoneDetailsSchema = z
  .object({
    label: z
      .string()
      .transform((s) => s.trim())
      .refine((s) => s.length <= 40, { message: "name too long" })
      .refine(isSafeText, { message: "name has invisible characters" })
      .optional(),
    workStart: z.number().int().min(0).max(23 * 60).optional(),
    workEnd: z.number().int().min(60).max(24 * 60).optional(),
    workDays: z.array(z.number().int().min(0).max(6)).max(7).optional(),
  })
  .strict();

export type TimezoneDetails = z.infer<typeof TimezoneDetailsSchema>;

export const TimezoneDataSchema = z
  .object({
    id: z.string().min(1).max(128),
    city: TrimmedString(LIMITS.cityNameMax, "city"),
    country: TrimmedString(LIMITS.countryNameMax, "country"),
    timezone: IanaZoneSchema,
    offsetMinutes: z
      .number()
      .int()
      .min(-12 * 60 - 60)
      .max(14 * 60 + 60),
    kind: TimezoneKindSchema.default("city"),
    abbreviation: z.string().max(8).optional(),
    region: z.string().max(80).optional(),
    ...TimezoneDetailsSchema.shape,
  })
  .strict();

export type TimezoneData = z.infer<typeof TimezoneDataSchema>;

// Loose schema for shared/imported data — id and offsetMinutes may be missing
// and will be re-derived during import.
export const ImportableTimezoneSchema = z
  .object({
    city: TrimmedString(LIMITS.cityNameMax, "city"),
    country: TrimmedString(LIMITS.countryNameMax, "country"),
    timezone: IanaZoneSchema,
    kind: TimezoneKindSchema.default("city"),
    abbreviation: z.string().max(8).optional(),
    region: z.string().max(80).optional(),
    ...TimezoneDetailsSchema.shape,
  })
  .strict();

export type ImportableTimezone = z.infer<typeof ImportableTimezoneSchema>;
