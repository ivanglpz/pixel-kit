import { mongo, type Types } from "mongoose";
import type {
  AccountRecord,
  AuthorRecord,
  LinkedOAuthAccountRecord,
  NewUserRecord,
  OAuthAccountRecord,
  OAuthLinkResult,
  ProfilePatch,
  UserRecord,
} from "@/db/ports/records";
import type { UsersRepository } from "@/db/ports/repositories";
import { isOAuthProvider, type OAuthProvider } from "@/domain/oauth";
import { UserSchema } from "./schemas/users";
import { firstCreated, sessionOptions, type MongoSession } from "./session";

const USER_FIELDS = "email fullName photoUrl";
const ACCOUNT_FIELDS = "email fullName photoUrl oauthAccounts createdAt";
const DUPLICATE_KEY_CODE = 11000;

interface StoredUser {
  readonly _id: Types.ObjectId;
  readonly email: string;
  readonly fullName: string;
  readonly photoUrl?: string | null;
}

interface StoredOAuthAccount {
  readonly provider: string;
  readonly providerUserId: string;
  readonly email?: string | null;
}

interface StoredAccount extends StoredUser {
  readonly oauthAccounts?: readonly StoredOAuthAccount[];
  readonly createdAt: Date;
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

function toLinkedAccounts(
  accounts: readonly StoredOAuthAccount[] | undefined,
): readonly LinkedOAuthAccountRecord[] {
  return (accounts ?? []).flatMap((account) =>
    isOAuthProvider(account.provider)
      ? [
          {
            provider: account.provider,
            email: typeof account.email === "string" ? account.email : null,
          },
        ]
      : [],
  );
}

function toAccountRecord(row: StoredAccount): AccountRecord {
  return {
    ...toUserRecord(row),
    oauthAccounts: toLinkedAccounts(row.oauthAccounts),
    createdAt: row.createdAt,
  };
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    error instanceof mongo.MongoServerError && error.code === DUPLICATE_KEY_CODE
  );
}

function oauthIdentityFilter(account: OAuthAccountRecord) {
  return {
    oauthAccounts: {
      $elemMatch: {
        provider: account.provider,
        providerUserId: account.providerUserId,
      },
    },
  };
}

export function createMongoUsers(session: MongoSession): UsersRepository {
  const findAccount = async (filter: object): Promise<AccountRecord | null> => {
    const row = await UserSchema.findOne(filter)
      .select(ACCOUNT_FIELDS)
      .session(session)
      .lean<StoredAccount>();
    return row === null ? null : toAccountRecord(row);
  };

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

    findAccountById(id: string): Promise<AccountRecord | null> {
      return findAccount({ _id: id });
    },

    findAccountByEmail(email: string): Promise<AccountRecord | null> {
      return findAccount({ email });
    },

    findAccountByOAuth(
      account: OAuthAccountRecord,
    ): Promise<AccountRecord | null> {
      return findAccount(oauthIdentityFilter(account));
    },

    async create(input: NewUserRecord): Promise<UserRecord> {
      const created = await UserSchema.create(
        [
          {
            email: input.email,
            password: null,
            passwordUpdatedAt: null,
            fullName: input.fullName,
            photoUrl: input.photoUrl,
            oauthAccounts: [
              {
                provider: input.oauthAccount.provider,
                providerUserId: input.oauthAccount.providerUserId,
                email: input.oauthAccount.email,
              },
            ],
          },
        ],
        sessionOptions(session),
      );
      return toUserRecord(firstCreated(created).toObject());
    },

    async linkOAuthAccount(
      userId: string,
      account: OAuthAccountRecord,
    ): Promise<OAuthLinkResult> {
      try {
        const row = await UserSchema.findOneAndUpdate(
          { _id: userId, "oauthAccounts.provider": { $ne: account.provider } },
          {
            $push: {
              oauthAccounts: {
                provider: account.provider,
                providerUserId: account.providerUserId,
                email: account.email,
              },
            },
          },
          { new: true },
        )
          .session(session)
          .lean<StoredUser>();
        if (row !== null) return { kind: "linked", user: toUserRecord(row) };
      } catch (error) {
        if (isDuplicateKeyError(error)) return { kind: "identity-taken" };
        throw error;
      }
      const exists = await UserSchema.exists({ _id: userId }).session(session);
      return exists ? { kind: "provider-connected" } : { kind: "not-found" };
    },

    async fillOAuthAccountEmail(
      userId: string,
      account: OAuthAccountRecord,
    ): Promise<void> {
      await UserSchema.updateOne(
        {
          _id: userId,
          oauthAccounts: {
            $elemMatch: {
              provider: account.provider,
              providerUserId: account.providerUserId,
              email: { $exists: false },
            },
          },
        },
        { $set: { "oauthAccounts.$.email": account.email } },
      ).session(session);
    },

    async unlinkOAuthAccountUnlessLast(
      userId: string,
      provider: OAuthProvider,
    ): Promise<AccountRecord | null> {
      const row = await UserSchema.findOneAndUpdate(
        {
          _id: userId,
          "oauthAccounts.provider": provider,
          oauthAccounts: { $elemMatch: { provider: { $ne: provider } } },
        },
        { $pull: { oauthAccounts: { provider } } },
        { new: true },
      )
        .select(ACCOUNT_FIELDS)
        .session(session)
        .lean<StoredAccount>();
      return row === null ? null : toAccountRecord(row);
    },

    async updateProfile(
      userId: string,
      patch: ProfilePatch,
    ): Promise<AccountRecord | null> {
      const row = await UserSchema.findByIdAndUpdate(
        userId,
        { $set: { fullName: patch.fullName } },
        { new: true },
      )
        .select(ACCOUNT_FIELDS)
        .session(session)
        .lean<StoredAccount>();
      return row === null ? null : toAccountRecord(row);
    },

    async setPhotoUrl(
      userId: string,
      photoUrl: string | null,
    ): Promise<boolean> {
      const row = await UserSchema.findByIdAndUpdate(
        userId,
        { $set: { photoUrl } },
        { new: true },
      )
        .select("_id")
        .session(session)
        .lean();
      return row !== null;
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
