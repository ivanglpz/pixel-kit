import mongoose from "mongoose";
import type { Database, Repositories } from "@/db/ports/repositories";
import { createMongoAccessTokens } from "./accessTokens";
import { createMongoAgentAudit } from "./agentAudit";
import { createMongoAgentEdits } from "./agentEdits";
import { createMongoAssets } from "./assets";
import { createMongoDocuments } from "./documents";
import { createMongoInvitations } from "./invitations";
import { createMongoNotifications } from "./notifications";
import { createMongoOAuth } from "./oauth";
import { createMongoOrganizations } from "./organizations";
import { createMongoProjects } from "./projects";
import { createMongoShareSlugs } from "./shareSlugs";
import type { MongoSession } from "./session";
import { createMongoUsers } from "./users";
import { createMongoVariables } from "./variables";

export function mongoRepositories(session: MongoSession): Repositories {
  return {
    users: createMongoUsers(session),
    organizations: createMongoOrganizations(session),
    projects: createMongoProjects(session),
    documents: createMongoDocuments(session),
    invitations: createMongoInvitations(session),
    notifications: createMongoNotifications(session),
    variables: createMongoVariables(session),
    accessTokens: createMongoAccessTokens(session),
    agentAudit: createMongoAgentAudit(session),
    agentEdits: createMongoAgentEdits(session),
    oauth: createMongoOAuth(session),
    assets: createMongoAssets(session),
    slugs: createMongoShareSlugs(session),
  };
}

function runMongoTransaction<T>(
  work: (tx: Repositories) => Promise<T>,
): Promise<T> {
  return mongoose.connection.transaction((session) =>
    work(mongoRepositories(session)),
  );
}

export const MONGO_DATABASE: Database = {
  ...mongoRepositories(null),
  transaction: runMongoTransaction,
};
