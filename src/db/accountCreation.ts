import { suggestOrganizationSlug } from "@/domain/organization-slug";
import { projectTemplateId } from "@/config/env";
import { getDatabase } from "@/db/ports/database";
import type { OAuthAccountRecord, UserRecord } from "@/db/ports/records";
import { copyTemplateProject } from "@/db/projectCopy";
import { transactWithSlugRetry } from "@/db/slugRetry";

const ACCOUNT_ORGANIZATION_NAME = "My Organization";

export interface NewAccount {
  readonly email: string;
  readonly fullName: string;
  readonly photoUrl: string | null;
  readonly oauthAccount: OAuthAccountRecord;
}

export async function createAccount(account: NewAccount): Promise<UserRecord> {
  const db = await getDatabase();
  const { user, organization } = await transactWithSlugRetry(db, async (tx) => {
    const created = await tx.users.create({
      email: account.email,
      fullName: account.fullName,
      photoUrl: account.photoUrl,
      oauthAccount: account.oauthAccount,
    });
    const owned = await tx.organizations.create({
      name: ACCOUNT_ORGANIZATION_NAME,
      slugBase: suggestOrganizationSlug(ACCOUNT_ORGANIZATION_NAME),
      ownerId: created.id,
    });
    return { user: created, organization: owned };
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
