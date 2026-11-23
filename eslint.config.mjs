import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Iconografía: solo `lucide-react`. Prohibido escribir <svg> a mano en código de producto.
    // `src/components/ui/**` es código generado por shadcn y queda excluido.
    files: ["src/**/*.{ts,tsx,js,jsx}"],
    ignores: ["src/components/ui/**"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "JSXOpeningElement[name.name='svg']",
          message:
            "No escribas <svg> a mano: usa un icono de lucide-react (ver AGENTS.md › Iconos). Una segunda librería de iconos requiere ADR.",
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "playwright-report/**",
    "test-results/**",
    // Packs de skills vendorizados (no son código de la app).
    ".agents/**",
    ".claude/**",
  ]),
]);

export default eslintConfig;
