import { suggestShareSlug } from "@/domain/share-slug";
import {
  resolveCreateRace,
  resolveImportOutcome,
  type GuestImportBody,
} from "@/domain/guest-import";
import { getDatabase } from "./ports/database";
import { transactWithSlugRetry } from "./slugRetry";
import { DEFAULT_PROJECT_PREVIEW_URL } from "./ports/records";
import { writeDocument } from "./projectDocument";

export interface GuestImportInput {
  readonly userId: string;
  readonly body: GuestImportBody;
}

export type GuestImportResult =
  | {
      readonly kind: "created";
      readonly projectId: string;
      readonly droppedCount: number;
    }
  | { readonly kind: "existing"; readonly projectId: string };

async function findImportedProjectId(
  userId: string,
  importId: string,
): Promise<string | null> {
  const db = await getDatabase();
  const existing = await db.projects.findByGuestImport(userId, importId);
  return existing === null ? null : existing.id;
}

async function createImportedProject(input: GuestImportInput): Promise<string> {
  const { body, userId } = input;
  const db = await getDatabase();
  return transactWithSlugRetry(db, async (tx) => {
    const project = await tx.projects.create({
      name: body.name,
      slugBase: suggestShareSlug("project", body.name),
      organizationId: body.organizationId,
      createdById: userId,
      storage: "nodes",
      currentPageId: null,
      previewUrl: DEFAULT_PROJECT_PREVIEW_URL,
      version: 1,
      mode: "DESIGN_MODE",
      isPublic: false,
      guestImportId: body.importId,
      prompt: "",
    });
    await writeDocument(tx, project.id, body.doc);
    return project.id;
  });
}

export async function importGuestProject(
  input: GuestImportInput,
): Promise<GuestImportResult> {
  const outcome = resolveImportOutcome(
    await findImportedProjectId(input.userId, input.body.importId),
  );
  if (outcome.kind === "existing") return outcome;
  try {
    const projectId = await createImportedProject(input);
    return {
      kind: "created",
      projectId,
      droppedCount: input.body.droppedCount,
    };
  } catch (error) {
    const raced = resolveCreateRace(
      error,
      await findImportedProjectId(input.userId, input.body.importId),
    );
    if (raced === null || raced.kind === "create") throw error;
    return raced;
  }
}
