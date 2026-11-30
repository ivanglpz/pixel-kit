import { dirname, relative, resolve, sep } from "node:path";

function toPosix(path) {
  return path.split(sep).join("/");
}

export function repoPath(context) {
  return toPosix(relative(context.cwd, context.filename));
}

export function normalizeSource(source, filename, cwd) {
  if (source.startsWith("@/")) return `src/${source.slice(2)}`;
  if (!source.startsWith(".")) return source;
  return toPosix(relative(cwd, resolve(dirname(filename), source)));
}
