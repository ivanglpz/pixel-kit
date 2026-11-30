import type { Types } from "mongoose";
import type { AuthorRecord, UserRecord } from "@/db/ports/records";
import type { UsersRepository } from "@/db/ports/repositories";
import { UserSchema } from "@/db/schemas/users";
import type { MongoSession } from "./session";

const USER_FIELDS = "email fullName photoUrl";

interface StoredUser {
  readonly _id: Types.ObjectId;
  readonly email: string;
  readonly fullName: string;
  readonly photoUrl?: string | null;
}

interface StoredUserName {
  readonly _id: Types.ObjectId;
  readonly fullName: string;
  readonly photoUrl?: string | null;
}

function toUserRecord(row: StoredUser): UserRecord {
  return {
    id: row._id.toString(),
    email: row.email,
    fullName: row.fullName,
    photoUrl: typeof row.photoUrl === "string" ? row.photoUrl : null,
  };
}

export function createMongoUsers(session: MongoSession): UsersRepository {
  return {
    async findById(id: string): Promise<UserRecord | null> {
      const row = await UserSchema.findById(id)
        .select(USER_FIELDS)
        .session(session)
        .lean<StoredUser>();
      return row === null ? null : toUserRecord(row);
    },

    async findByEmail(email: string): Promise<UserRecord | null> {
      const row = await UserSchema.findOne({ email })
        .select(USER_FIELDS)
        .session(session)
        .lean<StoredUser>();
      return row === null ? null : toUserRecord(row);
    },

    async findPublicNames(
      ids: readonly string[],
    ): Promise<ReadonlyMap<string, AuthorRecord>> {
      const rows = await UserSchema.find({ _id: { $in: ids } })
        .select("fullName photoUrl")
        .session(session)
        .lean<StoredUserName[]>();
      return new Map(
        rows.map((row) => [
          row._id.toString(),
          {
            fullName: row.fullName,
            photoUrl: typeof row.photoUrl === "string" ? row.photoUrl : null,
          },
        ]),
      );
    },
  };
}
