import { readFileSync } from "node:fs";

const DEPENDENCY_FIELDS = [
  "dependencies",
  "devDependencies",
  "optionalDependencies",
  "peerDependencies",
] as const;
const EXACT_VERSION = /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?(\+[0-9A-Za-z.-]+)?$/;

type DependencyField = (typeof DEPENDENCY_FIELDS)[number];
type PackageJson = Partial<Record<DependencyField, Record<string, string>>>;

interface LooseDependency {
  readonly field: DependencyField;
  readonly name: string;
  readonly range: string;
}

function readPackageJson(path: string): PackageJson {
  const parsed: unknown = JSON.parse(readFileSync(path, "utf8"));
  if (typeof parsed !== "object" || parsed === null) {
    throw new Error(`${path} is not a JSON object`);
  }
  return parsed;
}

function findLooseDependencies(pkg: PackageJson): readonly LooseDependency[] {
  return DEPENDENCY_FIELDS.flatMap((field) =>
    Object.entries(pkg[field] ?? {})
      .filter(([, range]) => !EXACT_VERSION.test(range))
      .map(([name, range]) => ({ field, name, range })),
  );
}

const loose = findLooseDependencies(readPackageJson("package.json"));

if (loose.length > 0) {
  console.error(
    [
      "check-exact-deps: package.json tiene versiones con rango. Todo el repo va con versión exacta para que pnpm-lock y package.json digan lo mismo y una actualización sea siempre un cambio explícito.",
      ...loose.map(
        ({ field, name, range }) => `  ${field}.${name}: "${range}"`,
      ),
      "Arreglo: escribe la versión exacta que tiene pnpm-lock.yaml (sin ^ ni ~), o instala con `pnpm add --save-exact <paquete>@<versión>`.",
    ].join("\n"),
  );
  process.exit(1);
}
