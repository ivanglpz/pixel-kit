import mongoose from "mongoose";
import {
  resolveCreateRace,
  resolveImportOutcome,
  type GuestImportBody,
} from "@/utils/guestImport";
import { writeDocumentRows } from "./projectDocument";
import { Project } from "./schemas/projects";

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
  const existing = await Project.findOne({
    createdBy: userId,
    guestImportId: importId,
  })
    .select("_id")
    .lean<{ _id: unknown }>();
  return existing === null ? null : String(existing._id);
}

async function createImportedProject(input: GuestImportInput): Promise<string> {
  const { body, userId } = input;
  return mongoose.connection.transaction(async (session) => {
    const [project] = await Project.create(
      [
        {
          name: body.name,
          organization: body.organizationId,
          createdBy: userId,
          storage: "nodes",
          version: 1,
          mode: "DESIGN_MODE",
          isPublic: false,
          guestImportId: body.importId,
        },
      ],
      { session },
    );
    await writeDocumentRows(project._id, body.doc, session);
    return String(project._id);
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
