import { z } from "@schemas/zod";

/**
 * Control characters, zero-width characters and bidirectional overrides. A
 * name holding them can display as something other than what it is (a
 * right-to-left override turns "evil.exe" into "exe.live"), so text from links,
 * files and the server is refused when it contains any.
 */
export const UNSAFE_TEXT = /[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩﻿]/;

export const isSafeText = (s: string) => !UNSAFE_TEXT.test(s);

/** An ISO 8601 date-time. The length cap matters: the format allows any number of fraction digits. */
export const IsoDateTime = z.string().max(40).datetime();
