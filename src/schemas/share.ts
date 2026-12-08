import { LIMITS } from "@config/index";
import { z } from "@schemas/zod";

import { IsoDateTime, isSafeText } from "./text";
import { IanaZoneSchema, ImportableTimezoneSchema } from "./timezone";
import { WorkspaceColorSchema, WorkspaceIconSchema } from "./workspace";

export const ShareSnapshotV2Schema = z
  .object({
    v: z.literal(2),
    ref: z
      .object({
        city: z.string().min(1).max(LIMITS.cityNameMax).refine(isSafeText),
        country: z.string().min(1).max(LIMITS.countryNameMax).refine(isSafeText),
        timezone: IanaZoneSchema,
      })
      .strict(),
    zones: z.array(ImportableTimezoneSchema).max(200),
    instantUtc: IsoDateTime,
    isModified: z.boolean(),
    workspace: z
      .object({
        name: z.string().min(1).max(LIMITS.workspaceNameMax).refine(isSafeText),
        description: z
          .string()
          .max(LIMITS.workspaceDescriptionMax)
          .refine((s) => isSafeText(s.replace(/\n/g, " ")))
          .optional(),
        color: WorkspaceColorSchema,
        icon: WorkspaceIconSchema,
      })
      .strict()
      .optional(),
  })
  .strict();

export type ShareSnapshotV2 = z.infer<typeof ShareSnapshotV2Schema>;
