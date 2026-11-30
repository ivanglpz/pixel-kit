import mongoose, { type ClientSession } from "mongoose";
import type { Database, Repositories } from "@/db/ports/repositories";
import { createMongoDocuments } from "./documents";
import { createMongoProjects } from "./projects";
import type { MongoSession } from "./session";

interface MongoRepositories extends Repositories {
  readonly session: MongoSession;
}

export function mongoRepositories(session: MongoSession): MongoRepositories {
  return {
    session,
    projects: createMongoProjects(session),
    documents: createMongoDocuments(session),
  };
}

function isMongoRepositories(tx: Repositories): tx is MongoRepositories {
  return "session" in tx;
}

export function mongoSession(tx: Repositories): ClientSession {
  if (!isMongoRepositories(tx) || tx.session === null) {
    throw new Error("A Mongo transaction is required");
  }
  return tx.session;
}

function runMongoTransaction<T>(
  work: (tx: Repositories) => Promise<T>,
): Promise<T> {
  return mongoose.connection.transaction((session) =>
    work(mongoRepositories(session)),
  );
}

export const MONGO_DATABASE: Database = {
  projects: createMongoProjects(null),
  documents: createMongoDocuments(null),
  transaction: runMongoTransaction,
};
