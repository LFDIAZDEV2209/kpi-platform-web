import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

/**
 * Guarda de la regla de iconos: <svg> a mano está prohibido en src/ (salvo components/ui).
 * Se ejecuta con la config real del repo.
 */
const eslint = new ESLint({ cwd: process.cwd() });
const SVG_SOURCE =
  'export function Bad() {\n  return <svg aria-hidden="true" />;\n}\n';

async function svgErrors(filePath: string): Promise<string[]> {
  const [result] = await eslint.lintText(SVG_SOURCE, { filePath });
  return (result?.messages ?? [])
    .filter((message) => message.ruleId === "no-restricted-syntax")
    .map((message) => message.message);
}

describe("regla de iconos (sin <svg> a mano)", () => {
  it("falla en código de producto", async () => {
    const errors = await svgErrors("src/features/demo/bad-icon.tsx");
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("lucide-react");
  }, 30_000);

  it("permite componentes generados de shadcn", async () => {
    expect(await svgErrors("src/components/ui/generated.tsx")).toHaveLength(0);
  }, 30_000);
});
