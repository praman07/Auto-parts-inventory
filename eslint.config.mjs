// ESLint flat config for the TanStack Start + Vite app.
// (Replaces the leftover eslint-config-next setup, which was never installed
// after the Next.js → TanStack Start migration, so `pnpm lint` crashed.)
import js from "@eslint/js";
import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import { defineConfig, globalIgnores } from "eslint/config";

export default defineConfig([
  globalIgnores([
    "dist/**",
    ".wrangler/**",
    ".open-next/**",
    "node_modules/**",
    "public/**",
    "src/routeTree.gen.ts",
    "src/app/dashboard/temp_stitch/**",
    "*.mjs",
  ]),
  {
    files: ["src/**/*.{ts,tsx}"],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    plugins: { "react-hooks": reactHooks },
    languageOptions: {
      ecmaVersion: 2022,
      globals: { ...globals.browser, ...globals.node },
    },
    rules: {
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
      // Legacy code relies on these heavily; keep them visible but non-blocking.
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
      "@typescript-eslint/no-require-imports": "warn",
      "@typescript-eslint/ban-ts-comment": "warn",
      "@typescript-eslint/no-empty-object-type": "warn",
      "no-empty": "warn",
      "prefer-const": "warn",
      "no-useless-escape": "warn",
      "no-case-declarations": "warn",
      "no-irregular-whitespace": "warn",
      "no-useless-assignment": "warn",
      "@typescript-eslint/no-unused-expressions": "warn",
    },
  },
  {
    files: ["src/**/__tests__/**/*.mjs"],
    languageOptions: { globals: { ...globals.node } },
  },
]);
