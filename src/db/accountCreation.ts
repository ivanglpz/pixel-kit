import { getDatabase } from "@/db/ports/database";
import type { OAuthAccountRecord, UserRecord } from "@/db/ports/records";
import { copyTemplateProject } from "@/db/projectCopy";
import { DEFAULT_AVATAR_URL } from "@/db/userAccount";

export interface NewAccount {
  readonly email: string;
  readonly fullName: string;
  readonly photoUrl: string | null;
  readonly oauthAccount: OAuthAccountRecord;
}

export async function createAccount(account: NewAccount): Promise<UserRecord> {
  const db = await getDatabase();
  const user = await db.users.create({
    email: account.email,
    fullName: account.fullName,
    photoUrl: account.photoUrl ?? DEFAULT_AVATAR_URL,
    oauthAccount: account.oauthAccount,
  });

  const organization = await db.organizations.create({
    name: "My Organization",
    ownerId: user.id,
  });

  const templateCopy = await copyTemplateProject({
    templateId: process.env.PROJECT_TEMPLATE!,
    organizationId: organization.id,
    userId: user.id,
  });
  if (templateCopy.kind === "not-found") {
    console.error("Template project not found; new user starts empty");
  }

  return user;
}
