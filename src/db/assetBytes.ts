import { randomUUID } from "node:crypto";
import { unlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import type { AssetProject } from "./assetAccess";
import { uploadProjectAsset, type AssetUploadOutcome } from "./assets";

async function withTempFile<Result>(
  bytes: Buffer,
  run: (filePath: string) => Promise<Result>,
): Promise<Result> {
  const filePath = path.join(tmpdir(), `pixel-kit-asset-${randomUUID()}`);
  try {
    await writeFile(filePath, bytes);
    return await run(filePath);
  } finally {
    await unlink(filePath).catch(() => undefined);
  }
}

export function uploadProjectAssetBytes(input: {
  readonly project: AssetProject;
  readonly userId: string;
  readonly bytes: Buffer;
  readonly name: string;
}): Promise<AssetUploadOutcome> {
  return withTempFile(input.bytes, (filePath) =>
    uploadProjectAsset({
      project: input.project,
      userId: input.userId,
      file: { filePath, name: input.name },
    }),
  );
}
