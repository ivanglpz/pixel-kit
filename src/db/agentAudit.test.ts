import { afterEach, describe, expect, it, vi } from "vitest";
import type { AgentAuditRecord } from "./ports/records";
import {
  isActivityCursor,
  listAgentActivity,
  NO_CALL_SCOPE,
  recordAgentCall,
  resolveCallScope,
} from "./agentAudit";
import { getDatabase } from "./ports/database";

vi.mock("./ports/database", () => ({ getDatabase: vi.fn() }));

const USER = "64b000000000000000000001";
const ORG = "64b000000000000000000002";
const PROJECT = "64b000000000000000000003";
const TOKEN = "64b000000000000000000004";

const insert = vi.fn(async () => undefined);
const listByUser = vi.fn(async (): Promise<readonly AgentAuditRecord[]> => []);
const findById = vi.fn(async () => ({ organizationId: ORG }));
const projectNames = vi.fn(async () => new Map([[PROJECT, "Landing"]]));
const organizationNames = vi.fn(async () => new Map([[ORG, "Acme"]]));

function installFakeDatabase(): void {
  vi.mocked(getDatabase).mockResolvedValue({
    agentAudit: { insert, listByUser },
    projects: { findById, findNames: projectNames },
    organizations: { findNames: organizationNames },
  } as never);
}

function row(id: string): AgentAuditRecord {
  return {
    id,
    userId: USER,
    tokenId: TOKEN,
    organizationId: ORG,
    projectId: PROJECT,
    tool: "get_project",
    access: "read",
    outcome: "ok",
    errorCode: null,
    durationMs: 12,
    createdAt: new Date("2026-12-01T10:00:00.000Z"),
  };
}

afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

describe("resolveCallScope", () => {
  it("keeps a valid organization without a lookup", async () => {
    installFakeDatabase();

    expect(await resolveCallScope(ORG, null)).toEqual({
      organizationId: ORG,
      projectId: null,
    });
    expect(findById).not.toHaveBeenCalled();
  });

  it("finds the organization of a project", async () => {
    installFakeDatabase();

    expect(await resolveCallScope(null, PROJECT)).toEqual({
      organizationId: ORG,
      projectId: PROJECT,
    });
  });

  it("ignores values that are not ids", async () => {
    expect(await resolveCallScope("../etc", { $ne: 1 })).toEqual(NO_CALL_SCOPE);
  });
});

describe("recordAgentCall", () => {
  it("stores the call without arguments or results", async () => {
    installFakeDatabase();

    await recordAgentCall({
      userId: USER,
      tokenId: TOKEN,
      scope: { organizationId: ORG, projectId: PROJECT },
      tool: "delete_page",
      access: "destructive",
      outcome: "error",
      errorCode: "forbidden",
      durationMs: 12.6,
    });

    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: USER,
        tokenId: TOKEN,
        organizationId: ORG,
        projectId: PROJECT,
        tool: "delete_page",
        access: "destructive",
        outcome: "error",
        errorCode: "forbidden",
        durationMs: 13,
        createdAt: expect.any(Date),
      }),
    );
  });
});

describe("recordAgentCall failures", () => {
  it("never throws when the database is down", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.mocked(getDatabase).mockRejectedValue(new Error("down"));

    await expect(
      recordAgentCall({
        userId: USER,
        tokenId: TOKEN,
        scope: NO_CALL_SCOPE,
        tool: "get_project",
        access: "read",
        outcome: "ok",
        errorCode: null,
        durationMs: -5,
      }),
    ).resolves.toBeUndefined();
  });
});

describe("listAgentActivity", () => {
  it("names organizations and projects and exposes the next cursor", async () => {
    installFakeDatabase();
    const rows = Array.from({ length: 26 }, (_, index) =>
      row(`64b0000000000000000001${String(index).padStart(2, "0")}`),
    );
    listByUser.mockResolvedValue(rows);

    const page = await listAgentActivity(USER, null, (tool) => `T:${tool}`);

    expect(listByUser).toHaveBeenCalledWith({
      userId: USER,
      limit: 26,
      beforeId: null,
    });
    expect(page.entries).toHaveLength(25);
    expect(page.nextCursor).toBe(page.entries[24]?.id);
    expect(page.entries[0]).toMatchObject({
      toolTitle: "T:get_project",
      organizationName: "Acme",
      projectName: "Landing",
      createdAt: "2026-12-01T10:00:00.000Z",
    });
  });

  it("has no cursor on the last page", async () => {
    installFakeDatabase();
    listByUser.mockResolvedValue([row("64b000000000000000000100")]);

    const page = await listAgentActivity(USER, null, () => "x");

    expect(page.nextCursor).toBeNull();
  });
});

describe("isActivityCursor", () => {
  it("accepts ids only", () => {
    expect(isActivityCursor(PROJECT)).toBe(true);
    expect(isActivityCursor("nope")).toBe(false);
    expect(isActivityCursor(undefined)).toBe(false);
  });
});
