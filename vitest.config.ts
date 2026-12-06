import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  // Vite resolves the tsconfig "paths" aliases itself.
  resolve: { tsconfigPaths: true },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./tests/setup/vitest.setup.ts"],
    include: ["tests/unit/**/*.{test,spec}.{ts,tsx}", "tests/integration/**/*.{test,spec}.{ts,tsx}"],
    exclude: ["tests/e2e/**", "node_modules/**", ".next/**"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html", "lcov"],
      include: ["src/**/*.{ts,tsx}"],
      exclude: [
        "src/**/index.ts",
        "src/**/*.d.ts",
        "src/ui/primitives/**",
        "src/data/**",
      ],
      // Floors at the level measured in December 2026: raise them as tests
      // are added, never lower them. UI components are mostly exercised by
      // the Playwright suite, which this report does not count.
      thresholds: {
        lines: 55,
        branches: 52,
        functions: 41,
        statements: 54,
        "src/domain/**/*.ts": { lines: 95, branches: 83, functions: 94, statements: 92 },
        "src/infrastructure/**/*.ts": { lines: 68, branches: 59, functions: 64, statements: 66 },
        "src/application/**/*.ts": { lines: 41, branches: 34, functions: 41, statements: 39 },
      },
    },
  },
});
