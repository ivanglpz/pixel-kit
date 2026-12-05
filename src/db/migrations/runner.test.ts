import { describe, expect, it, vi } from "vitest";
import type { MigrationStore } from "@/db/ports/migration-store";
import {
  describeMigrationRun,
  runMigrations,
  sortMigrations,
  type Migration,
} from "./runner";

const NOW = new Date("2026-12-04T12:00:00Z");

interface FakeStore extends MigrationStore {
  readonly applied: Map<string, Date>;
  readonly acquire: ReturnType<typeof vi.fn>;
  readonly release: ReturnType<typeof vi.fn>;
}

function createStore(lockedBy: string | null = null): FakeStore {
  const applied = new Map<string, Date>();
  const acquire = vi.fn(
    async (owner: string) => lockedBy === null || lockedBy === owner,
  );
  const release = vi.fn(async () => undefined);
  return {
    applied,
    acquire,
    release,
    listApplied: async () =>
      [...applied].map(([name, appliedAt]) => ({ name, appliedAt })),
    recordApplied: async (name, appliedAt) => {
      applied.set(name, appliedAt);
    },
    acquireLock: acquire,
    releaseLock: release,
  };
}

function migration(
  name: string,
  up: () => Promise<void> = async () => undefined,
): Migration<null> {
  return { name, up };
}

function run(store: MigrationStore, migrations: readonly Migration<null>[]) {
  return runMigrations({
    store,
    migrations,
    context: null,
    owner: "me",
    now: () => NOW,
    lockTtlMs: 1000,
  });
}

describe("sortMigrations", () => {
  it("orders by the date in the name", () => {
    const sorted = sortMigrations([
      migration("202612050000-b"),
      migration("202601010000-a"),
      migration("202612041200-c"),
    ]);
    expect(sorted.map((item) => item.name)).toEqual([
      "202601010000-a",
      "202612041200-c",
      "202612050000-b",
    ]);
  });

  it("refuses names without a date and repeated names", () => {
    expect(() => sortMigrations([migration("backfill")])).toThrow(
      "YYYYMMDDHHmm",
    );
    expect(() =>
      sortMigrations([
        migration("202601010000-a"),
        migration("202601010000-a"),
      ]),
    ).toThrow("twice");
  });
});

describe("runMigrations", () => {
  it("applies the pending migrations in order and records the date", async () => {
    const store = createStore();
    const order = vi.fn();
    const result = await run(store, [
      migration("202612050000-b", async () => order("b")),
      migration("202601010000-a", async () => order("a")),
    ]);
    expect(result).toEqual({
      kind: "done",
      applied: ["202601010000-a", "202612050000-b"],
    });
    expect(order.mock.calls).toEqual([["a"], ["b"]]);
    expect(store.applied.get("202601010000-a")).toEqual(NOW);
  });

  it("applies nothing the second time", async () => {
    const store = createStore();
    const up = vi.fn(async () => undefined);
    const migrations = [migration("202601010000-a", up)];
    await run(store, migrations);
    expect(await run(store, migrations)).toEqual({
      kind: "done",
      applied: [],
    });
    expect(up).toHaveBeenCalledTimes(1);
  });
});

describe("runMigrations history", () => {
  it("applies only the migrations added after the last run", async () => {
    const store = createStore();
    await run(store, [migration("202601010000-a")]);
    const result = await run(store, [
      migration("202601010000-a"),
      migration("202602010000-b"),
    ]);
    expect(result).toEqual({ kind: "done", applied: ["202602010000-b"] });
  });

  it("ignores migrations applied by newer code that this build does not know", async () => {
    const store = createStore();
    store.applied.set("209901010000-future", NOW);
    expect(await run(store, [migration("202601010000-a")])).toEqual({
      kind: "done",
      applied: ["202601010000-a"],
    });
  });
});

describe("runMigrations locking and failures", () => {
  it("does nothing while another process holds the lock", async () => {
    const store = createStore("someone-else");
    const up = vi.fn(async () => undefined);
    expect(await run(store, [migration("202601010000-a", up)])).toEqual({
      kind: "locked",
    });
    expect(up).not.toHaveBeenCalled();
    expect(store.release).not.toHaveBeenCalled();
  });

  it("releases the lock when it finishes", async () => {
    const store = createStore();
    await run(store, [migration("202601010000-a")]);
    expect(store.acquire).toHaveBeenCalledWith("me", NOW, 1000);
    expect(store.release).toHaveBeenCalledWith("me");
  });

  it("stops at the first failure, keeps what was applied and releases the lock", async () => {
    const store = createStore();
    const boom = new Error("boom");
    const later = vi.fn(async () => undefined);
    const result = await run(store, [
      migration("202601010000-a"),
      migration("202602010000-b", async () => {
        throw boom;
      }),
      migration("202603010000-c", later),
    ]);
    expect(result).toEqual({
      kind: "failed",
      applied: ["202601010000-a"],
      failed: "202602010000-b",
      error: boom,
    });
    expect([...store.applied.keys()]).toEqual(["202601010000-a"]);
    expect(later).not.toHaveBeenCalled();
    expect(store.release).toHaveBeenCalledWith("me");
  });
});

describe("describeMigrationRun", () => {
  it("says what happened in one line per migration", () => {
    expect(describeMigrationRun({ kind: "done", applied: [] })).toEqual([
      "migrations: nothing pending",
    ]);
    expect(describeMigrationRun({ kind: "locked" })).toHaveLength(1);
    expect(
      describeMigrationRun({
        kind: "failed",
        applied: ["a"],
        failed: "b",
        error: new Error("boom"),
      }),
    ).toEqual(["migrations: applied a", "migrations: b failed: boom"]);
  });
});
