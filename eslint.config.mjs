// ESLint 10 flat config. eslint-config-next 16 ships flat configs, so no
// compatibility layer is needed.
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import prettier from "eslint-config-prettier/flat";
import simpleImportSort from "eslint-plugin-simple-import-sort";

// Reuse the typescript-eslint plugin instance Next registers for .ts/.tsx, so
// the same rules can run on .mjs scripts without redefining the plugin.
const tsPlugin = nextVitals.find(c => c.name === "next/typescript")?.plugins?.[
  "@typescript-eslint"
];
if (!tsPlugin)
  throw new Error(
    "eslint-config-next no longer registers @typescript-eslint under next/typescript"
  );

export default defineConfig([
  globalIgnores([
    ".next/**",
    "node_modules/**",
    "playwright-report/**",
    "test-results/**",
    "coverage/**",
    "postcss.config.mjs",
    "tailwind.config.ts",
    "scripts/**",
    "next-env.d.ts",
  ]),
  ...nextVitals,
  prettier,
  {
    files: ["**/*.mjs", "**/*.js"],
    plugins: { "@typescript-eslint": tsPlugin },
  },
  {
    // Zod must be configured before any schema exists (see src/schemas/zod.ts).
    files: ["**/*.ts", "**/*.tsx"],
    ignores: ["src/schemas/zod.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "zod",
              importNames: ["z"],
              message: "Import z from @schemas/zod: it turns off Zod's eval probe, which the CSP reports.",
            },
          ],
        },
      ],
    },
  },
  {
    // The service worker runs in its own global scope.
    files: ["public/sw.js"],
    languageOptions: {
      sourceType: "script",
      globals: {
        self: "readonly",
        caches: "readonly",
        fetch: "readonly",
        Request: "readonly",
        Response: "readonly",
        URL: "readonly",
        setTimeout: "readonly",
      },
    },
  },
  {
    plugins: { "simple-import-sort": simpleImportSort },
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      "no-console": ["warn", { allow: ["warn", "error"] }],
      "simple-import-sort/imports": "warn",
      "simple-import-sort/exports": "warn",
    },
  },
  {
    files: ["**/*.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { prefer: "type-imports" },
      ],
    },
  },
  {
    files: ["tests/**/*.{ts,tsx}", "**/*.test.{ts,tsx}", "**/*.spec.{ts,tsx}"],
    rules: {
      "no-console": "off",
      "@typescript-eslint/no-explicit-any": "off",
    },
  },
  {
    // Command-line tools: printing results is their job.
    files: ["design-system/scripts/**/*.mjs"],
    rules: { "no-console": "off" },
  },
  {
    files: ["src/data/**/*.{ts,tsx}"],
    rules: { "@typescript-eslint/no-explicit-any": "off" },
  },
]);
