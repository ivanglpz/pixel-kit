import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { guardrailsPlugin } from "./index.mjs";

const state = JSON.parse(readFileSync(new URL("./rules.json", import.meta.url), "utf8"));
const repoRoot = fileURLToPath(new URL("../../", import.meta.url));
const entries = Object.entries(state.rules);

const typedParser = state.typedParser
  ? [{ files: ["**/*.{ts,tsx,mts,cts}"], languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: repoRoot } } }]
  : [];

export const guardrailsConfig = [
  { plugins: { guardrails: guardrailsPlugin }, linterOptions: state.linterOptions },
  ...typedParser,
  ...entries.map(([name, entry]) => ({
    ...(entry.files ? { files: entry.files } : {}),
    ...(entry.ignores ? { ignores: entry.ignores } : {}),
    rules: { [name]: [entry.level, ...(entry.options ?? [])] },
  })),
];
