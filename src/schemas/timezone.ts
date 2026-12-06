import { LIMITS } from "@config/index";
import { isValidIanaZone } from "@domain/timezone/iana";
import { z } from "zod";

const TrimmedString = (max: number, label: string) =>
  z
    .string()
    .transform((s) => s.trim())
    .refine((s) => s.length > 0, { message: `${label} required` })
    .refine((s) => s.length <= max, { message: `${label} too long` });

export const IanaZoneSchema = z
  .string()
  .min(1, "timezone required")
  .max(80, "timezone too long")
  .refine(isValidIanaZone, { message: "invalid timezone" });

export const TimezoneKindSchema = z.enum(["city", "abbreviation"]);

/** Bidirectional overrides and control characters could make a name lie about itself. */
 
const UNSAFE_TEXT = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/;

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
      .refine((s) => !UNSAFE_TEXT.test(s), { message: "name has invisible characters" })
      .optional(),
    workStart: z.number().int().min(0).max(23 * 60).optional(),
    workEnd: z.number().int().min(60).max(24 * 60).optional(),
    workDays: z.array(z.number().int().min(0).max(6)).max(7).optional(),
  })
  .strict();

export type TimezoneDetails = z.infer<typeof TimezoneDetailsSchema>;

export const TimezoneDataSchema = z
  .object({
    id: z.string().min(1),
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
