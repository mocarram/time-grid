import { z } from "zod";

// Zod compiles parsers with `new Function` when it may, and probes for that
// once. Our Content-Security-Policy forbids eval, and browsers report the
// probe as a violation even though Zod catches it, so use the interpreter.
// Every module imports `z` from here, so this runs before any schema exists.
z.config({ jitless: true });

export { z };
