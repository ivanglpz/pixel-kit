import { projectTemplateId } from "@/config/env";
import { isEntityId } from "@/domain/ids";
import { serializeProject, type SerializedProject } from "@/editor/document";
import {
  GUEST_TEMPLATE_CACHE_CONTROL,
  PUBLIC_MISSING_CACHE_CONTROL,
} from "@/utils/cache-control";
import { NO_SERVER_TIMING } from "@/utils/server-timing";
import { getDatabase } from "./ports/database";
import { readDocumentState } from "./projectDocument";

export type GuestTemplateRead =
  | {
      readonly kind: "ok";
      readonly name: string;
      readonly document: SerializedProject;
      readonly cacheControl: string;
    }
  | {
      readonly kind: "missing";
      readonly error: string;
      readonly cacheControl: string;
    }
  | { readonly kind: "unreadable" };

function missing(error: string): GuestTemplateRead {
  return { kind: "missing", error, cacheControl: PUBLIC_MISSING_CACHE_CONTROL };
}

export async function readGuestTemplate(): Promise<GuestTemplateRead> {
  const templateId = projectTemplateId();
  if (!isEntityId(templateId)) return missing("Template not configured");

  const db = await getDatabase();
  const template = await db.projects.findById(templateId);
  if (template === null) return missing("Template not found");

  const read = await readDocumentState(template, NO_SERVER_TIMING);
  return read.kind === "unreadable"
    ? { kind: "unreadable" }
    : {
        kind: "ok",
        name: template.name,
        document: serializeProject(read.doc),
        cacheControl: GUEST_TEMPLATE_CACHE_CONTROL,
      };
}
