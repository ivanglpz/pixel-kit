import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  parseNodeRow,
  parsePageRow,
  type NodeRow,
  type PageRow,
  type ProjectOp,
} from "@/editor/document";
import type { NewProjectRecord, NewUserRecord } from "./records";
import type { Database } from "./repositories";

export interface DatabaseContractRunner {
  readonly open: () => Promise<Database>;
  readonly close: () => Promise<void>;
}

const CONTRACT_TIMEOUT_MS = 60_000;
const BULK_NODE_COUNT = 2002;
const DELETED_NODE_COUNT = 1001;
const PAGE_ID = "contract-page";

function uniqueSuffix(): string {
  return randomUUID().slice(0, 8);
}

function newUser(provider: "google" | "github"): NewUserRecord {
  const suffix = uniqueSuffix();
  return {
    email: `contract-${suffix}@example.com`,
    fullName: `Contract ${suffix}`,
    photoUrl: "",
    oauthAccount: {
      provider,
      providerUserId: `contract-${suffix}`,
      email: `contract-${suffix}@example.com`,
    },
  };
}

function newProject(
  organizationId: string,
  createdById: string,
  overrides: Partial<NewProjectRecord>,
): NewProjectRecord {
  return {
    name: `Contract ${uniqueSuffix()}`,
    slugBase: "contract-design",
    organizationId,
    createdById,
    previewUrl: "./default_bg.png",
    version: 1,
    mode: "DESIGN_MODE",
    storage: "nodes",
    currentPageId: null,
    isPublic: false,
    guestImportId: null,
    prompt: "",
    ...overrides,
  };
}

function pageRow(rootIds: readonly string[]): PageRow {
  const row = parsePageRow({ pageId: PAGE_ID, name: "Page", rootIds });
  if (row === null) throw new Error("contract page row is not valid");
  return row;
}

function nodeRow(nodeId: string): NodeRow {
  const row = parseNodeRow({
    pageId: PAGE_ID,
    nodeId,
    kind: "FRAME",
    parentId: null,
    children: [],
    props: {},
  });
  if (row === null) throw new Error("contract node row is not valid");
  return row;
}

type DatabaseAccess = () => Database;

async function createOwner(db: DatabaseAccess) {
  const user = await db().users.create(newUser("google"));
  const organization = await db().organizations.create({
    name: `Contract org ${uniqueSuffix()}`,
    slugBase: `contract-${uniqueSuffix()}`,
    ownerId: user.id,
  });
  return { user, organization };
}

async function roundTripsEntities(db: DatabaseAccess): Promise<void> {
  const input = newUser("github");
  const user = await db().users.create(input);
  expect(await db().users.findById(user.id)).toEqual(user);
  expect(user.email).toBe(input.email);
  const account = await db().users.findAccountById(user.id);
  expect(account?.createdAt).toBeInstanceOf(Date);

  const organization = await db().organizations.create({
    name: "Contract round trip",
    slugBase: `contract-${uniqueSuffix()}`,
    ownerId: user.id,
  });
  expect(await db().organizations.findById(organization.id)).toEqual(
    organization,
  );
  expect(organization.slug).toMatch(/^contract-/);

  const project = await db().projects.create(
    newProject(organization.id, user.id, {}),
  );
  expect(await db().projects.findById(project.id)).toEqual(project);
  expect(project.currentPageId).toBeNull();
  expect(project.guestImportId).toBeNull();
  expect(project.createdAt).toBeInstanceOf(Date);
}

async function commitsOnExpectedRev(db: DatabaseAccess): Promise<void> {
  const { user, organization } = await createOwner(db);
  const project = await db().projects.create(
    newProject(organization.id, user.id, {}),
  );
  const applied = await db().projects.commitRev(
    project.id,
    project.rev,
    "change-1",
    null,
  );
  expect(applied).toMatchObject({ kind: "applied", rev: project.rev + 1 });
  expect(
    await db().projects.commitRev(project.id, project.rev, "change-2", null),
  ).toEqual({ kind: "conflict", rev: project.rev + 1 });
}

function bulkWriteOps(nodeIds: readonly string[]): readonly ProjectOp[] {
  return [
    { kind: "upsertPage", page: pageRow(nodeIds) },
    ...nodeIds.map(
      (nodeId): ProjectOp => ({ kind: "upsertNode", node: nodeRow(nodeId) }),
    ),
  ];
}

function bulkDeleteOps(nodeIds: readonly string[]): readonly ProjectOp[] {
  return nodeIds
    .slice(0, DELETED_NODE_COUNT)
    .map(
      (nodeId): ProjectOp => ({ kind: "deleteNode", pageId: PAGE_ID, nodeId }),
    );
}

async function writesAndDeletesInChunks(db: DatabaseAccess): Promise<void> {
  const { user, organization } = await createOwner(db);
  const project = await db().projects.create(
    newProject(organization.id, user.id, {}),
  );
  const nodeIds = Array.from(
    { length: BULK_NODE_COUNT },
    (_, index) => `node-${index}`,
  );
  await db().documents.applyOps(project.id, bulkWriteOps(nodeIds));
  const written = await db().documents.readRows(project.id, { pageId: null });
  expect(written.pages).toHaveLength(1);
  expect(written.nodes).toHaveLength(BULK_NODE_COUNT);

  await db().documents.applyOps(project.id, bulkDeleteOps(nodeIds));
  expect(
    (await db().documents.readRows(project.id, { pageId: PAGE_ID })).nodes,
  ).toHaveLength(BULK_NODE_COUNT - DELETED_NODE_COUNT);

  await db().documents.deleteForProjects([project.id]);
  expect(await db().documents.readRows(project.id, { pageId: null })).toEqual({
    pages: [],
    nodes: [],
  });
}

async function rollsBackFailedTransaction(db: DatabaseAccess): Promise<void> {
  const { user } = await createOwner(db);
  const created: { current: string | null } = { current: null };
  await expect(
    db().transaction(async (tx) => {
      const organization = await tx.organizations.create({
        name: "Contract rollback",
        slugBase: `contract-${uniqueSuffix()}`,
        ownerId: user.id,
      });
      created.current = organization.id;
      throw new Error("contract rollback");
    }),
  ).rejects.toThrow("contract rollback");
  expect(created.current).not.toBeNull();
  expect(await db().organizations.findById(String(created.current))).toBeNull();
}

async function keepsSlugsUnique(db: DatabaseAccess): Promise<void> {
  const first = await createOwner(db);
  const second = await createOwner(db);
  const slug = `contract-${uniqueSuffix()}`;
  const visibility = {
    isPublic: true,
    slug,
    description: null,
    websiteUrl: null,
  };
  expect(
    await db().organizations.updateVisibility(
      first.organization.id,
      visibility,
      new Date(),
    ),
  ).toMatchObject({ kind: "updated" });
  expect(
    await db().organizations.updateVisibility(
      second.organization.id,
      visibility,
      new Date(),
    ),
  ).toEqual({ kind: "slug-taken" });
  await keepsHistoricalSlugReserved(
    db,
    first.organization.id,
    second.organization.id,
    slug,
  );
}

async function keepsHistoricalSlugReserved(
  db: DatabaseAccess,
  firstId: string,
  secondId: string,
  slug: string,
): Promise<void> {
  const visibility = {
    isPublic: true,
    slug,
    description: null,
    websiteUrl: null,
  };
  const renamed = `renamed-${uniqueSuffix()}`;
  expect(
    await db().organizations.updateVisibility(
      firstId,
      { ...visibility, slug: renamed },
      new Date(),
    ),
  ).toMatchObject({ kind: "updated" });
  expect(
    await db().organizations.updateVisibility(secondId, visibility, new Date()),
  ).toEqual({ kind: "slug-taken" });
  expect(
    await db().slugs.resolve({ kind: "organization", scope: "", slug }),
  ).toMatchObject({ targetId: firstId });
}

async function reclaimsOwnOldOrganizationSlug(
  db: DatabaseAccess,
): Promise<void> {
  const { organization } = await createOwner(db);
  const original = `contract-${uniqueSuffix()}`;
  const next = `contract-${uniqueSuffix()}`;
  const visibility = {
    isPublic: true,
    slug: original,
    description: null,
    websiteUrl: null,
  };
  await db().organizations.updateVisibility(
    organization.id,
    visibility,
    new Date(),
  );
  await db().organizations.updateVisibility(
    organization.id,
    { ...visibility, slug: next },
    new Date(),
  );
  const back = await db().organizations.updateVisibility(
    organization.id,
    visibility,
    new Date(),
  );
  expect(back).toMatchObject({ kind: "updated" });
  expect(await db().organizations.findById(organization.id)).toMatchObject({
    slug: original,
  });
  expect(
    await db().slugs.resolve({
      kind: "organization",
      scope: "",
      slug: next,
    }),
  ).toMatchObject({ targetId: organization.id });
}

async function createMovedProject(
  db: DatabaseAccess,
  owner: { readonly organizationId: string; readonly userId: string },
  slugBase: string,
  remaining: number,
): Promise<readonly string[]> {
  if (remaining === 0) return [];
  const project = await db().projects.create(
    newProject(owner.organizationId, owner.userId, { slugBase }),
  );
  await db().projects.setSlug(project.id, `moved-${uniqueSuffix()}`);
  return [
    String(project.slug),
    ...(await createMovedProject(db, owner, slugBase, remaining - 1)),
  ];
}

async function skipsTrimmedAndForeignAliases(
  db: DatabaseAccess,
): Promise<void> {
  const { user, organization } = await createOwner(db);
  const slugs = await createMovedProject(
    db,
    { organizationId: organization.id, userId: user.id },
    "a".repeat(60),
    3,
  );
  expect(new Set(slugs).size).toBe(3);
  expect(slugs.every((slug) => slug.length <= 60)).toBe(true);
}

async function numbersProjectSlugsPerOrganization(
  db: DatabaseAccess,
): Promise<void> {
  const { user, organization } = await createOwner(db);
  const first = await db().projects.create(
    newProject(organization.id, user.id, {}),
  );
  const second = await db().projects.create(
    newProject(organization.id, user.id, {}),
  );
  expect(first.slug).toBe("contract-design");
  expect(second.slug).toBe("contract-design-2");
  const other = await createOwner(db);
  const elsewhere = await db().projects.create(
    newProject(other.organization.id, other.user.id, {}),
  );
  expect(elsewhere.slug).toBe("contract-design");
}

async function keepsOldProjectSlugClaimed(db: DatabaseAccess): Promise<void> {
  const { user, organization } = await createOwner(db);
  const project = await db().projects.create(
    newProject(organization.id, user.id, {}),
  );
  const renamed = `renamed-${uniqueSuffix()}`;
  expect(await db().projects.setSlug(project.id, renamed)).toMatchObject({
    kind: "updated",
  });
  const old = await db().slugs.resolve({
    kind: "project",
    scope: organization.id,
    slug: String(project.slug),
  });
  expect(old?.targetId).toBe(project.id);
  const another = await db().projects.create(
    newProject(organization.id, user.id, {}),
  );
  expect(await db().projects.setSlug(another.id, renamed)).toEqual({
    kind: "slug-taken",
  });
  expect(await db().projects.setSlug(another.id, String(project.slug))).toEqual(
    { kind: "slug-taken" },
  );
}

async function rejectsRepeatedGuestImport(db: DatabaseAccess): Promise<void> {
  const { user, organization } = await createOwner(db);
  const guestImportId = `guest-${uniqueSuffix()}`;
  const imported = await db().projects.create(
    newProject(organization.id, user.id, { guestImportId }),
  );
  await expect(
    db().projects.create(
      newProject(organization.id, user.id, { guestImportId }),
    ),
  ).rejects.toThrow();
  expect(await db().projects.findByGuestImport(user.id, guestImportId)).toEqual(
    imported,
  );
  await db().projects.create(newProject(organization.id, user.id, {}));
  await db().projects.create(newProject(organization.id, user.id, {}));
}

async function refusesForeignOAuthIdentity(db: DatabaseAccess): Promise<void> {
  const owner = newUser("github");
  await db().users.create(owner);
  const other = await db().users.create(newUser("google"));
  expect(
    await db().users.linkOAuthAccount(other.id, owner.oauthAccount),
  ).toEqual({ kind: "identity-taken" });
}

async function chargesTokenWindow(db: DatabaseAccess): Promise<void> {
  const { user } = await createOwner(db);
  const hash = `contract-${randomUUID()}`;
  await db().accessTokens.create({
    userId: user.id,
    name: "Contract token",
    hash,
    prefix: "pk_contract",
  });
  const charge = {
    now: new Date(),
    cost: 1,
    expiredUntil: new Date(Date.now() - CONTRACT_TIMEOUT_MS),
    maxCountBeforeCharge: 1,
  };
  expect(await db().accessTokens.chargeLiveWindow(hash, charge)).not.toBeNull();
  expect(await db().accessTokens.chargeLiveWindow(hash, charge)).not.toBeNull();
  expect(await db().accessTokens.chargeLiveWindow(hash, charge)).toBeNull();
  expect(await db().accessTokens.findWindow(hash, new Date())).toMatchObject({
    count: 2,
  });
}

async function bindsManualTokenToEverything(db: DatabaseAccess): Promise<void> {
  const { user } = await createOwner(db);
  const hash = `contract-${randomUUID()}`;
  await db().accessTokens.create({
    userId: user.id,
    name: "Contract token",
    hash,
    prefix: "pk_contract",
  });
  const charge = contractCharge(new Date());
  expect(await db().accessTokens.chargeLiveWindow(hash, charge)).toMatchObject({
    binding: { kind: "manual" },
  });
}

async function filtersProjectNamesLiterally(db: DatabaseAccess): Promise<void> {
  const { user, organization } = await createOwner(db);
  const literal = await db().projects.create(
    newProject(organization.id, user.id, { name: "Alpha (v1).*" }),
  );
  await db().projects.create(
    newProject(organization.id, user.id, { name: "Alpha v1 other" }),
  );
  const found = await db().projects.listByOrganization(organization.id, {
    nameContains: "(V1).*",
    limit: null,
    offset: 0,
  });
  expect(found.map((project) => project.id)).toEqual([literal.id]);
}

const ONE_HOUR_MS = 60 * 60 * 1000;

async function consumesAuthorizationCodeOnce(
  db: DatabaseAccess,
): Promise<void> {
  const { user, organization } = await createOwner(db);
  const now = new Date();
  const hash = `code-${randomUUID()}`;
  await db().oauth.createCode({
    hash,
    clientId: "contract-client",
    userId: user.id,
    organizationId: organization.id,
    scopes: ["mcp:read", "mcp:edit"],
    redirectUri: "https://claude.ai/api/mcp/auth_callback",
    codeChallenge: "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM",
    expiresAt: new Date(now.getTime() + ONE_HOUR_MS),
  });
  expect(await db().oauth.consumeCode(hash, now)).toMatchObject({
    userId: user.id,
    organizationId: organization.id,
    scopes: ["mcp:read", "mcp:edit"],
  });
  expect(await db().oauth.consumeCode(hash, now)).toBeNull();
}

async function refusesExpiredAuthorizationCode(
  db: DatabaseAccess,
): Promise<void> {
  const { user, organization } = await createOwner(db);
  const now = new Date();
  const hash = `code-${randomUUID()}`;
  await db().oauth.createCode({
    hash,
    clientId: "contract-client",
    userId: user.id,
    organizationId: organization.id,
    scopes: ["mcp:read"],
    redirectUri: "https://claude.ai/api/mcp/auth_callback",
    codeChallenge: "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM",
    expiresAt: new Date(now.getTime() - 1),
  });
  expect(await db().oauth.consumeCode(hash, now)).toBeNull();
}

async function rotatesRefreshOnce(db: DatabaseAccess): Promise<void> {
  const { user, organization } = await createOwner(db);
  const now = new Date();
  const first = `refresh-${randomUUID()}`;
  const second = `refresh-${randomUUID()}`;
  const grant = await db().oauth.createGrant({
    userId: user.id,
    clientId: "contract-client",
    clientName: "Contract client",
    organizationId: organization.id,
    scopes: ["mcp:read"],
    refreshHash: first,
    refreshExpiresAt: new Date(now.getTime() + ONE_HOUR_MS),
    createdAt: now,
  });
  const rotation = {
    presentedHash: first,
    nextHash: second,
    nextExpiresAt: new Date(now.getTime() + ONE_HOUR_MS),
    now,
  };
  expect(await db().oauth.rotateRefresh(rotation)).toMatchObject({
    id: grant.id,
    refreshHash: second,
    previousRefreshHash: first,
  });
  expect(await db().oauth.rotateRefresh(rotation)).toBeNull();
  expect(await db().oauth.findGrantByRefresh(first)).toMatchObject({
    id: grant.id,
  });
}

interface GrantFixture {
  readonly userId: string;
  readonly grantId: string;
  readonly organizationId: string;
  readonly hash: string;
  readonly now: Date;
  readonly charge: ReturnType<typeof contractCharge>;
}

function contractCharge(now: Date) {
  return {
    now,
    cost: 1,
    expiredUntil: new Date(now.getTime() - CONTRACT_TIMEOUT_MS),
    maxCountBeforeCharge: 10,
  };
}

async function createGrantWithToken(
  db: DatabaseAccess,
  tokenExpiresInMs: number,
): Promise<GrantFixture> {
  const { user, organization } = await createOwner(db);
  const now = new Date();
  const grant = await db().oauth.createGrant({
    userId: user.id,
    clientId: "contract-client",
    clientName: "Contract client",
    organizationId: organization.id,
    scopes: ["mcp:read"],
    refreshHash: `refresh-${randomUUID()}`,
    refreshExpiresAt: new Date(now.getTime() + ONE_HOUR_MS),
    createdAt: now,
  });
  const hash = `contract-${randomUUID()}`;
  await db().accessTokens.createForGrant({
    userId: user.id,
    grantId: grant.id,
    organizationId: organization.id,
    scopes: ["mcp:read"],
    name: "Contract client",
    hash,
    prefix: "pk_contract",
    expiresAt: new Date(now.getTime() + tokenExpiresInMs),
    issuedAt: now,
  });
  return {
    userId: user.id,
    grantId: grant.id,
    organizationId: organization.id,
    hash,
    now,
    charge: contractCharge(now),
  };
}

async function revokesGrantAndItsTokens(db: DatabaseAccess): Promise<void> {
  const fixture = await createGrantWithToken(db, ONE_HOUR_MS);
  const { userId, grantId, hash, now, charge } = fixture;
  expect(await db().accessTokens.chargeLiveWindow(hash, charge)).toMatchObject({
    binding: {
      kind: "grant",
      organizationId: fixture.organizationId,
      scopes: ["mcp:read"],
    },
  });
  expect(await db().oauth.listActiveGrants(userId)).toHaveLength(1);
  expect(await db().oauth.revokeGrantForUser(userId, grantId, now)).toBe(true);
  await db().accessTokens.revokeForGrant(grantId, now);
  expect(await db().accessTokens.chargeLiveWindow(hash, charge)).toBeNull();
  expect(await db().oauth.listActiveGrants(userId)).toHaveLength(0);
}

async function supersedesPreviousGrantToken(db: DatabaseAccess): Promise<void> {
  const first = await createGrantWithToken(db, ONE_HOUR_MS);
  const { hash, charge, grantId, userId, organizationId, now } = first;
  await db().accessTokens.chargeLiveWindow(hash, charge);
  await db().accessTokens.chargeLiveWindow(hash, charge);
  const nextHash = `contract-${randomUUID()}`;
  await db().accessTokens.createForGrant({
    userId,
    grantId,
    organizationId,
    scopes: ["mcp:read"],
    name: "Contract client",
    hash: nextHash,
    prefix: "pk_contract",
    expiresAt: new Date(now.getTime() + ONE_HOUR_MS),
    issuedAt: now,
  });
  expect(await db().accessTokens.chargeLiveWindow(hash, charge)).toBeNull();
  expect(await db().accessTokens.findWindow(nextHash, now)).toMatchObject({
    count: 2,
  });
}

async function refusesExpiredGrantToken(db: DatabaseAccess): Promise<void> {
  const { hash, now, charge } = await createGrantWithToken(db, -1);
  expect(await db().accessTokens.chargeLiveWindow(hash, charge)).toBeNull();
  expect(await db().accessTokens.findWindow(hash, now)).toBeNull();
}

async function findsPublicAuthorNames(db: DatabaseAccess): Promise<void> {
  const user = await db().users.create(newUser("google"));
  const names = await db().users.findPublicNames([user.id]);
  expect(names.get(user.id)?.fullName).toBe(user.fullName);
}

function describeRecords(db: DatabaseAccess): void {
  it("round-trips users, organizations and projects with ids, dates and nulls", () =>
    roundTripsEntities(db));
  it("applies a commit on the expected rev and reports a conflict on a stale one", () =>
    commitsOnExpectedRev(db));
  it(
    "writes and deletes more than one chunk of nodes, then the whole project",
    () => writesAndDeletesInChunks(db),
    CONTRACT_TIMEOUT_MS,
  );
  it("rolls back every write when the transaction fails", () =>
    rollsBackFailedTransaction(db));
}

function describeConstraints(db: DatabaseAccess): void {
  it("keeps organization slugs unique", () => keepsSlugsUnique(db));
  it("lets an organization take back its own old slug", () =>
    reclaimsOwnOldOrganizationSlug(db));
  it("skips aliases of trimmed candidates when numbering slugs", () =>
    skipsTrimmedAndForeignAliases(db));
  it("numbers project slugs per organization", () =>
    numbersProjectSlugsPerOrganization(db));
  it("keeps an old project slug claimed by its project", () =>
    keepsOldProjectSlugClaimed(db));
  it("rejects a repeated guest import but lets projects without one coexist", () =>
    rejectsRepeatedGuestImport(db));
  it("refuses to link an OAuth identity that belongs to another user", () =>
    refusesForeignOAuthIdentity(db));
  it("charges a token window up to its limit", () => chargesTokenWindow(db));
  it("consumes an authorization code only once", () =>
    consumesAuthorizationCodeOnce(db));
  it("refuses an expired authorization code", () =>
    refusesExpiredAuthorizationCode(db));
  it("rotates a refresh token once and keeps the previous hash for reuse detection", () =>
    rotatesRefreshOnce(db));
  it("revokes a grant together with its access tokens", () =>
    revokesGrantAndItsTokens(db));
  it("refuses an expired grant access token", () =>
    refusesExpiredGrantToken(db));
  it("revokes the earlier grant token and keeps its rate window", () =>
    supersedesPreviousGrantToken(db));
  it("binds a manual token to every organization and permission", () =>
    bindsManualTokenToEverything(db));
}

function describeQueries(db: DatabaseAccess): void {
  it("filters project names literally and without case", () =>
    filtersProjectNamesLiterally(db));
  it("finds public author names by id", () => findsPublicAuthorNames(db));
}

export function describeDatabaseContract(
  name: string,
  runner: DatabaseContractRunner | null,
): void {
  describe.skipIf(runner === null)(`${name} database contract`, () => {
    const opened: { current: Database | null } = { current: null };

    const db = (): Database => {
      if (opened.current === null) throw new Error("database is not open");
      return opened.current;
    };

    beforeAll(async () => {
      if (runner !== null) opened.current = await runner.open();
    }, CONTRACT_TIMEOUT_MS);

    afterAll(async () => {
      if (runner !== null) await runner.close();
    }, CONTRACT_TIMEOUT_MS);

    describeRecords(db);
    describeConstraints(db);
    describeQueries(db);
  });
}
