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
    organizationId,
    createdById,
    previewUrl: "./default_bg.png",
    version: 1,
    mode: "DESIGN_MODE",
    storage: "nodes",
    currentPageId: null,
    isPublic: false,
    guestImportId: null,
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
    ownerId: user.id,
  });
  expect(await db().organizations.findById(organization.id)).toEqual(
    organization,
  );
  expect(organization.slug).toBeNull();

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
  expect(
    await db().documents.readRows(project.id, { pageId: null }),
  ).toEqual({ pages: [], nodes: [] });
}

async function rollsBackFailedTransaction(db: DatabaseAccess): Promise<void> {
  const { user } = await createOwner(db);
  const created: { current: string | null } = { current: null };
  await expect(
    db().transaction(async (tx) => {
      const organization = await tx.organizations.create({
        name: "Contract rollback",
        ownerId: user.id,
      });
      created.current = organization.id;
      throw new Error("contract rollback");
    }),
  ).rejects.toThrow("contract rollback");
  expect(created.current).not.toBeNull();
  expect(
    await db().organizations.findById(String(created.current)),
  ).toBeNull();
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
    ),
  ).toMatchObject({ kind: "updated" });
  expect(
    await db().organizations.updateVisibility(
      second.organization.id,
      visibility,
    ),
  ).toEqual({ kind: "slug-taken" });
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
  expect(
    await db().projects.findByGuestImport(user.id, guestImportId),
  ).toEqual(imported);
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
  expect(await db().accessTokens.findWindow(hash)).toMatchObject({ count: 2 });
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
  it("rejects a repeated guest import but lets projects without one coexist", () =>
    rejectsRepeatedGuestImport(db));
  it("refuses to link an OAuth identity that belongs to another user", () =>
    refusesForeignOAuthIdentity(db));
  it("charges a token window up to its limit", () => chargesTokenWindow(db));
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
