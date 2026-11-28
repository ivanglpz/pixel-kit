import { IncomingForm, type Fields, type Files } from "formidable";
import type { NextApiRequest } from "next";

export type ParsedForm =
  | { readonly kind: "parsed"; readonly fields: Fields; readonly files: Files }
  | { readonly kind: "failed"; readonly error: unknown };

export async function parseMultipartForm(
  req: NextApiRequest,
): Promise<ParsedForm> {
  try {
    const [fields, files] = await new IncomingForm({
      keepExtensions: true,
    }).parse(req);
    return { kind: "parsed", fields, files };
  } catch (error) {
    return { kind: "failed", error };
  }
}
