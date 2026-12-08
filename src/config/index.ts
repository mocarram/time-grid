export const APP_NAME = "TimeGrid";
export const APP_VERSION = "0.2.0";

export const LIMITS = {
  workspaceNameMin: 1,
  workspaceNameMax: 60,
  workspaceDescriptionMax: 280,
  workspaceMin: 1,
  workspacesPerUserMax: 50,
  timezonesPerWorkspaceMax: 50,
  cityNameMax: 80,
  countryNameMax: 80,
  shareUrlMaxBytes: 2048,
  syncDebounceMs: 2000,
  syncRetryMaxAttempts: 5,
  syncRetryBaseMs: 1000,
  syncRequestTimeoutMs: 8000,
  searchResultsCap: 40,
  storageQuarantinePrefix: "tg:quarantine:",
} as const;

export const STORAGE_KEYS = {
  v2: "tg:state:v2",
  legacyWorkspaces: "world-clock-workspaces",
  legacyActiveWorkspace: "world-clock-active-workspace",
  deviceId: "tg:device-id",
  syncRevision: "tg:sync:revision",
  /** Set when signing in from this device, so later visits check the session. */
  signedInHint: "tg:auth:hint",
} as const;

export const REDIS_KEYS = {
  userV2: (userId: string) => `tg:user:${userId}:v2`,
  userV1: (userId: string) => `user:${userId}`,
} as const;

export const SHARE_URL = {
  version: 2,
  paramVersion: "v",
  paramPayload: "payload",
} as const;

export const WORKSPACE_COLOR_VALUES = [
  "blue",
  "green",
  "purple",
  "orange",
  "pink",
  "cyan",
  "yellow",
  "red",
] as const;

export type WorkspaceColor = (typeof WORKSPACE_COLOR_VALUES)[number];

export const WORKSPACE_ICON_VALUES = [
  "Building2",
  "Users",
  "Heart",
  "Plane",
  "Briefcase",
  "Home",
  "Globe",
  "Star",
  "Coffee",
  "Laptop",
  "Calendar",
  "Clock",
  "MapPin",
  "Compass",
  "Target",
  "Zap",
  "User",
] as const;

export type WorkspaceIcon = (typeof WORKSPACE_ICON_VALUES)[number];

/** Display names for the workspace hues (colours come from the design system). */
export const WORKSPACE_COLOR_NAMES: Record<WorkspaceColor, string> = {
  blue: "Blue",
  green: "Green",
  purple: "Purple",
  orange: "Orange",
  pink: "Pink",
  cyan: "Cyan",
  yellow: "Yellow",
  red: "Red",
};
