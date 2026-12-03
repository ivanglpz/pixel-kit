import { RuleTester } from "eslint";
import { describe, it } from "node:test";

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

export async function makeTester({ typed = false } = {}) {
  const tseslint = await import("typescript-eslint").catch(() => null);
  return new RuleTester({
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      ...(tseslint ? { parser: tseslint.parser } : {}),
      parserOptions: {
        ecmaFeatures: { jsx: true },
        ...(typed ? { projectService: { allowDefaultProject: ["*.ts"] }, tsconfigRootDir: process.cwd() } : {}),
      },
    },
  });
}
