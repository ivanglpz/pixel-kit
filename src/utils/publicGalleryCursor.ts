const OBJECT_ID_PATTERN = /^[a-f0-9]{24}$/;
const TIMESTAMP_PATTERN = /^\d{1,15}$/;

export interface PublicGalleryCursor {
  readonly updatedAt: Date;
  readonly id: string;
}

export function encodePublicGalleryCursor(project: {
  readonly id: string;
  readonly updatedAt: string | null;
}): string | null {
  if (project.updatedAt === null) return null;
  const time = Date.parse(project.updatedAt);
  return Number.isNaN(time) ? null : `${time}.${project.id}`;
}

export function decodePublicGalleryCursor(
  value: unknown,
): PublicGalleryCursor | null {
  if (typeof value !== "string") return null;
  const [time, id, ...rest] = value.split(".");
  if (rest.length > 0 || time === undefined || id === undefined) return null;
  if (!TIMESTAMP_PATTERN.test(time) || !OBJECT_ID_PATTERN.test(id)) {
    return null;
  }
  return { updatedAt: new Date(Number(time)), id };
}
