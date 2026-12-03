import { projectTemplateId } from "@/config/env";
import { getDatabase } from "@/db/ports/database";
import type { OAuthAccountRecord, UserRecord } from "@/db/ports/records";
import { copyTemplateProject } from "@/db/projectCopy";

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
    photoUrl: account.photoUrl,
    oauthAccount: account.oauthAccount,
  });

  const organization = await db.organizations.create({
    name: "My Organization",
    ownerId: user.id,
  });

  const templateId = projectTemplateId();
  if (templateId === null) {
    console.error("PROJECT_TEMPLATE is not set; new user starts empty");
    return user;
  }

  const templateCopy = await copyTemplateProject({
    templateId,
    organizationId: organization.id,
    userId: user.id,
  });
  if (templateCopy.kind === "not-found") {
    console.error("Template project not found; new user starts empty");
  }

  return user;
}
