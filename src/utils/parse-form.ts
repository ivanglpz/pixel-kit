import { IncomingForm, type Fields, type Files } from "formidable";
import type { NextApiRequest } from "next";

const PAYLOAD_TOO_LARGE = 413;

export interface MultipartLimits {
  readonly maxFileSize: number;
}

export type ParsedForm =
  | { readonly kind: "parsed"; readonly fields: Fields; readonly files: Files }
  | {
      readonly kind: "failed";
      readonly reason: "too-large" | "unreadable";
      readonly error: unknown;
    };

function isTooLarge(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  const record: Readonly<Record<string, unknown>> = { ...error };
  return record.httpCode === PAYLOAD_TOO_LARGE;
}

export async function parseMultipartForm(
  req: NextApiRequest,
  limits: MultipartLimits,
): Promise<ParsedForm> {
  try {
    const [fields, files] = await new IncomingForm({
      keepExtensions: true,
      maxFiles: 1,
      maxFileSize: limits.maxFileSize,
      maxTotalFileSize: limits.maxFileSize,
      allowEmptyFiles: true,
      minFileSize: 0,
    }).parse(req);
    return { kind: "parsed", fields, files };
  } catch (error) {
    return {
      kind: "failed",
      reason: isTooLarge(error) ? "too-large" : "unreadable",
      error,
    };
  }
}

export function readFormField(
  fields: Readonly<Record<string, readonly string[] | undefined>>,
  name: string,
): string | null {
  const value = fields[name];
  if (value === undefined) return null;
  const [first] = value;
  return typeof first === "string" && first !== "" ? first : null;
}
