import { copyTemplateProject } from "@/db/projectCopy";
import { Organization } from "@/db/schemas/organizations";
import { UserSchema } from "@/db/schemas/users";
import {
  DEFAULT_AVATAR_URL,
  hashPassword,
  type TokenUser,
} from "@/db/userAccount";
import { Types } from "mongoose";

export interface NewAccount {
  readonly email: string;
  readonly fullName: string;
  readonly password: string | null;
  readonly photoUrl: string | null;
  readonly oauthAccount: {
    readonly provider: string;
    readonly providerUserId: string;
  } | null;
}

export async function createAccount(account: NewAccount): Promise<TokenUser> {
  const user = await UserSchema.create({
    email: account.email,
    password:
      account.password === null ? null : await hashPassword(account.password),
    passwordUpdatedAt: account.password === null ? null : new Date(),
    fullName: account.fullName,
    photoUrl: account.photoUrl ?? DEFAULT_AVATAR_URL,
    oauthAccounts: account.oauthAccount === null ? [] : [account.oauthAccount],
  });

  const organization = await Organization.create({
    name: "My Organization",
    members: [{ user: new Types.ObjectId(user._id), role: "owner" }],
  });

  const templateCopy = await copyTemplateProject({
    templateId: process.env.PROJECT_TEMPLATE!,
    organizationId: organization._id,
    userId: user._id,
  });
  if (templateCopy.kind === "not-found") {
    console.error("Template project not found; new user starts empty");
  }

  return user;
}
