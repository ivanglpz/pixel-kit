import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { ImageTransform, StorageProvider } from "./types";

export type StorageResponseMode = "ok" | "timeout";

export interface StorageContractSubject {
  readonly provider: StorageProvider;
}

const PIXEL_PNG = Uint8Array.from(
  Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
    "base64",
  ),
);

const UNSAFE_KEYS = ["../escape", "assets/../../escape", "/absolute", ""];

const COVER_TRANSFORM: ImageTransform = {
  width: 64,
  height: 64,
  fit: "cover",
  focus: "center",
};

function prepareWorkspace(): (fileName: string) => Promise<string> {
  const workspace: { current: string } = { current: "" };

  beforeAll(async () => {
    workspace.current = await mkdtemp(join(tmpdir(), "storage-contract-"));
  });

  afterAll(async () => {
    await rm(workspace.current, { recursive: true, force: true });
  });

  return async (fileName) => {
    const filePath = join(workspace.current, fileName);
    await writeFile(filePath, PIXEL_PNG);
    return filePath;
  };
}

function describeRoundTrip(
  makeSubject: (mode: StorageResponseMode) => StorageContractSubject,
  writePixel: (fileName: string) => Promise<string>,
): void {
  it("reads back the same bytes it uploaded and gives a public url", async () => {
    const { provider } = makeSubject("ok");
    const key = "contract/projects/p1/a1";
    const uploaded = await provider.upload({
      filePath: await writePixel("round-trip.png"),
      key,
      overwrite: false,
    });
    expect(uploaded).toMatchObject({
      kind: "ok",
      value: { key, width: 1, height: 1, mimeType: "image/png" },
    });
    expect(provider.publicUrl(key, null)).toContain(key);
    const read = await provider.read(key);
    expect(read.kind).toBe("ok");
    if (read.kind !== "ok") return;
    expect(Array.from(read.value.bytes)).toEqual(Array.from(PIXEL_PNG));
    expect(read.value.mimeType).toBe("image/png");
  });
}

function describeRemoval(
  makeSubject: (mode: StorageResponseMode) => StorageContractSubject,
  writePixel: (fileName: string) => Promise<string>,
): void {
  it("removes keys idempotently, including keys that never existed", async () => {
    const { provider } = makeSubject("ok");
    const key = "contract/projects/p1/removed";
    await provider.upload({
      filePath: await writePixel("removed.png"),
      key,
      overwrite: false,
    });
    const first = await provider.remove([key, "contract/missing"]);
    expect(first).toEqual({
      kind: "ok",
      value: { removedKeys: [key, "contract/missing"] },
    });
    expect(await provider.remove([key])).toEqual({
      kind: "ok",
      value: { removedKeys: [key] },
    });
    expect((await provider.read(key)).kind).toBe("failed");
  });
}

function describeUnsafeKeys(
  makeSubject: (mode: StorageResponseMode) => StorageContractSubject,
  writePixel: (fileName: string) => Promise<string>,
): void {
  it.each(UNSAFE_KEYS)("rejects the unsafe key %j", async (key) => {
    const { provider } = makeSubject("ok");
    const filePath = await writePixel("unsafe.png");
    expect(
      await provider.upload({ filePath, key, overwrite: false }),
    ).toMatchObject({ kind: "failed", reason: "rejected" });
    expect(await provider.read(key)).toMatchObject({
      kind: "failed",
      reason: "rejected",
    });
  });

  it("maps a slow backend to a timeout failure", async () => {
    const { provider } = makeSubject("timeout");
    const filePath = await writePixel("timeout.png");
    expect(
      await provider.upload({
        filePath,
        key: "contract/slow",
        overwrite: false,
      }),
    ).toMatchObject({ kind: "failed", reason: "timeout" });
    expect(await provider.read("contract/slow")).toMatchObject({
      kind: "failed",
      reason: "timeout",
    });
  });
}

function describeTransforms(
  makeSubject: (mode: StorageResponseMode) => StorageContractSubject,
): void {
  it("only changes the url for a transform when it supports transforms", () => {
    const { provider } = makeSubject("ok");
    const key = "contract/projects/p1/transformed";
    const plain = provider.publicUrl(key, null);
    const transformed = provider.publicUrl(key, COVER_TRANSFORM);
    if (provider.capabilities.transforms) {
      expect(transformed).not.toBe(plain);
    } else {
      expect(transformed).toBe(plain);
    }
  });
}

export function describeStorageContract(
  name: string,
  makeSubject: (mode: StorageResponseMode) => StorageContractSubject,
): void {
  describe(`${name} storage contract`, () => {
    const writePixel = prepareWorkspace();
    describeRoundTrip(makeSubject, writePixel);
    describeRemoval(makeSubject, writePixel);
    describeUnsafeKeys(makeSubject, writePixel);
    describeTransforms(makeSubject);
  });
}
