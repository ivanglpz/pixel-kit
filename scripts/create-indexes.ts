import mongoose from "mongoose";
import { AccessToken } from "../src/db/schemas/accessTokens";
import { Asset } from "../src/db/schemas/assets";
import { OrganizationInvitation } from "../src/db/schemas/invitations";
import { Node } from "../src/db/schemas/nodes";
import { UserNotification } from "../src/db/schemas/notifications";
import { Organization } from "../src/db/schemas/organizations";
import { Page } from "../src/db/schemas/pages";
import { Project } from "../src/db/schemas/projects";
import { UserSchema } from "../src/db/schemas/users";
import { VariableCollectionModel } from "../src/db/schemas/variableCollections";

interface IndexedModel {
  readonly collection: { readonly collectionName: string };
  createIndexes(): Promise<unknown>;
}

const MODELS: readonly IndexedModel[] = [
  AccessToken,
  Asset,
  OrganizationInvitation,
  Node,
  UserNotification,
  Organization,
  Page,
  Project,
  UserSchema,
  VariableCollectionModel,
];

function printLine(text: string): void {
  process.stdout.write(`${text}\n`);
}

async function main(): Promise<void> {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error("MONGO_URI is not set");
  await mongoose.connect(uri, { autoIndex: false });
  try {
    for (const model of MODELS) {
      await model.createIndexes();
      printLine(`${model.collection.collectionName}: indexes ready`);
    }
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error: unknown) => {
  process.stderr.write(`${String(error)}\n`);
  process.exitCode = 1;
});
