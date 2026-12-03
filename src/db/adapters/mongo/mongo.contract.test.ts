import mongoose from "mongoose";
import { testMongoUri } from "@/config/env";
import {
  describeDatabaseContract,
  type DatabaseContractRunner,
} from "@/db/ports/contract";
import { connectMongo } from "./connection";
import { MONGO_DATABASE } from "./database";

const TEST_MONGO_URI = testMongoUri();

function createMongoRunner(uri: string): DatabaseContractRunner {
  return {
    open: async () => {
      await connectMongo({ uri, autoIndex: true });
      await mongoose.connection.dropDatabase();
      await Promise.all(
        Object.values(mongoose.models).map((model) => model.syncIndexes()),
      );
      return MONGO_DATABASE;
    },
    close: async () => {
      await mongoose.disconnect();
      globalThis.mongoConnection = undefined;
    },
  };
}

describeDatabaseContract(
  "mongo",
  TEST_MONGO_URI ? createMongoRunner(TEST_MONGO_URI) : null,
);
