import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

interface SecretPattern {
  readonly kind: string;
  readonly pattern: RegExp;
  readonly allowed?: RegExp;
}

interface Finding {
  readonly file: string;
  readonly line: number;
  readonly kind: string;
}

const SECRET_PATTERNS: readonly SecretPattern[] = [
  {
    kind: "Stripe-style key",
    pattern: /\b(pk|sk|rk)_(live|test)_[A-Za-z0-9]{8,}/g,
  },
  { kind: "pixel-kit access token", pattern: /\bpk_[A-Za-z0-9_-]{43}\b/g },
  { kind: "OpenAI key", pattern: /\bsk-(proj-)?[A-Za-z0-9_-]{20,}/g },
  { kind: "GitHub token", pattern: /\bgh[pousr]_[A-Za-z0-9]{20,}/g },
  { kind: "AWS access key", pattern: /\bAKIA[0-9A-Z]{16}\b/g },
  { kind: "Google API key", pattern: /\bAIza[0-9A-Za-z_-]{35}/g },
  { kind: "PostHog token", pattern: /\bphc_[A-Za-z0-9]{20,}/g },
  {
    kind: "JWT",
    pattern:
      /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g,
  },
  { kind: "private key", pattern: /-----BEGIN [A-Z ]*PRIVATE KEY/g },
  {
    kind: "URL with credentials",
    pattern: /\b[a-z][a-z0-9+.-]*:\/\/[^\s/:@'"`]+:[^\s/@'"`]+@/g,
    allowed: /:\/\/user:pass@/,
  },
  {
    kind: "Cloudinary account URL",
    pattern: /res\.cloudinary\.com\/[A-Za-z0-9_-]+/g,
    allowed: /res\.cloudinary\.com\/demo$/,
  },
  {
    kind: "email",
    pattern: /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g,
    allowed: /@((.+\.)?example\.(com|org|net)|.+\.(example|test|invalid))$/i,
  },
];

const SKIPPED_PATHS: readonly RegExp[] = [
  /^pnpm-lock\.yaml$/,
  /^public\/fonts\//,
  /^graphify-out\//,
  /\.(png|jpe?g|gif|webp|ico|svg|woff2?|ttf|otf|pdf|zip)$/i,
];

const APPROVED_EXCEPTIONS: ReadonlyMap<string, ReadonlySet<string>> = new Map([
  ["src/features/marketing/utils/legal.ts", new Set(["email"])],
]);

function listFiles(args: readonly string[]): readonly string[] {
  if (args.length > 0) return args;
  return execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" })
    .split("\0")
    .filter((file) => file.length > 0);
}

function isSkipped(file: string): boolean {
  return SKIPPED_PATHS.some((pattern) => pattern.test(file));
}

function isApproved(file: string, kind: string): boolean {
  return APPROVED_EXCEPTIONS.get(file)?.has(kind) ?? false;
}

function readText(file: string): string | null {
  try {
    const content = readFileSync(file, "utf8");
    return content.includes("\0") ? null : content;
  } catch {
    return null;
  }
}

function findInLine(file: string, text: string, line: number): Finding[] {
  return SECRET_PATTERNS.flatMap(({ kind, pattern, allowed }) =>
    [...text.matchAll(pattern)]
      .filter((match) => !allowed?.test(match[0]))
      .filter(() => !isApproved(file, kind))
      .map(() => ({ file, line, kind })),
  );
}

function findInFile(file: string): readonly Finding[] {
  if (isSkipped(file)) return [];
  const content = readText(file);
  if (content === null) return [];
  return content
    .split("\n")
    .flatMap((text, index) => findInLine(file, text, index + 1));
}

const findings = listFiles(process.argv.slice(2)).flatMap(findInFile);

if (findings.length > 0) {
  console.error(
    [
      "check-secrets: the repo is public, so tokens, keys, credentials, real emails and account URLs can't be versioned.",
      "Read secrets from an environment variable (document it in SELF_HOSTING.md) and use obvious fake data in tests and copy: user@example.com, pk_test_xxx, res.cloudinary.com/demo, https://user:pass@example.com.",
      "If the value was real, rotate it: removing it from the code does not remove it from git history.",
      ...findings.map(({ file, line, kind }) => `  ${file}:${line} ${kind}`),
    ].join("\n"),
  );
  process.exit(1);
}
