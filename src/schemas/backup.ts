import { LIMITS } from "@config/index";
import { z } from "@schemas/zod";

import { IsoDateTime } from "./text";
import { ImportableTimezoneSchema } from "./timezone";
import {
  WorkspaceColorSchema,
  WorkspaceCreateInputSchema,
  WorkspaceIconSchema,
} from "./workspace";

/** Largest backup file the app will read. */
export const BACKUP_MAX_BYTES = 1_000_000;

/**
 * A workspace backup. No ids or stored offsets: both are rebuilt on import, so
 * a file can never collide with or overwrite existing data.
 */
export const BackupWorkspaceSchema = z
  .object({
    name: WorkspaceCreateInputSchema.shape.name,
    description: WorkspaceCreateInputSchema.shape.description,
    color: WorkspaceColorSchema,
    icon: WorkspaceIconSchema,
    reference: ImportableTimezoneSchema.optional(),
    timezones: z
      .array(ImportableTimezoneSchema)
      .max(LIMITS.timezonesPerWorkspaceMax),
  })
  .strict();

export const BackupFileSchema = z
  .object({
    app: z.literal("TimeGrid"),
    kind: z.literal("workspaces"),
    v: z.literal(1),
    exportedAt: IsoDateTime,
    workspaces: z
      .array(BackupWorkspaceSchema)
      .min(1)
      .max(LIMITS.workspacesPerUserMax),
  })
  .strict();

export type BackupFile = z.infer<typeof BackupFileSchema>;
export type BackupWorkspace = z.infer<typeof BackupWorkspaceSchema>;
