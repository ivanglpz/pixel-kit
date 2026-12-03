import { readFile } from "node:fs/promises";
import { describe, expect, it, vi } from "vitest";
import { describeStorageContract, type StorageResponseMode } from "../contract";
import { createCloudinaryProvider } from "./cloudinary";
import { readCloudinaryConfig } from "./cloudinary.config";

const UPLOAD_ROOT = "https://res.cloudinary.com/demo/image/upload/";

interface FakeCloudinaryState {
  readonly mode: StorageResponseMode;
  readonly objects: ReadonlyMap<string, Uint8Array<ArrayBuffer>>;
}

const state = vi.hoisted(() => {
  const current: { current: FakeCloudinaryState } = {
    current: { mode: "ok", objects: new Map() },
  };
  return current;
});

const timeoutError = vi.hoisted(
  () => () => Object.assign(new Error("Request Timeout"), { http_code: 499 }),
);

const describeTransformation = vi.hoisted(
  () =>
    (transformation: unknown): string =>
      Array.isArray(transformation)
        ? transformation
            .map((step: unknown) =>
              typeof step === "object" && step !== null
                ? Object.entries(step)
                    .map(([name, value]) => `${name}_${String(value)}`)
                    .join(",")
                : "",
            )
            .join("/")
        : "",
);

const uploader = vi.hoisted(() => ({
  upload: async (filePath: string, options: { readonly public_id: string }) => {
    if (state.current.mode === "timeout") throw timeoutError();
    const bytes = new Uint8Array(await readFile(filePath));
    state.current = {
      ...state.current,
      objects: new Map([...state.current.objects, [options.public_id, bytes]]),
    };
    return {
      public_id: options.public_id,
      secure_url: `https://res.cloudinary.com/demo/image/upload/${options.public_id}`,
      width: 1,
      height: 1,
      bytes: bytes.length,
      format: "png",
    };
  },
}));

const api = vi.hoisted(() => ({
  delete_resources: async (keys: readonly string[]) => {
    if (state.current.mode === "timeout") throw timeoutError();
    const deleted = Object.fromEntries(
      keys.map((key) => [
        key,
        state.current.objects.has(key) ? "deleted" : "not_found",
      ]),
    );
    state.current = {
      ...state.current,
      objects: new Map(
        [...state.current.objects].filter(([key]) => !keys.includes(key)),
      ),
    };
    return { deleted };
  },
}));

const v2 = vi.hoisted(() => ({
  config: () => undefined,
  url: (key: string, options: { readonly transformation?: unknown }) => {
    const transformation = describeTransformation(options.transformation);
    return `https://res.cloudinary.com/demo/image/upload/${transformation === "" ? "" : `${transformation}/`}${key}`;
  },
  uploader,
  api,
}));

vi.mock("cloudinary", () => ({ v2 }));

function serveFromStore(input: string | URL | Request): Promise<Response> {
  if (state.current.mode === "timeout") {
    return Promise.reject(
      new DOMException("The operation timed out", "TimeoutError"),
    );
  }
  const url = input instanceof Request ? input.url : String(input);
  const bytes = url.startsWith(UPLOAD_ROOT)
    ? state.current.objects.get(url.slice(UPLOAD_ROOT.length))
    : undefined;
  return Promise.resolve(
    bytes === undefined
      ? new Response(null, { status: 404 })
      : new Response(bytes, { headers: { "content-type": "image/png" } }),
  );
}

vi.stubGlobal("fetch", serveFromStore);

const CONFIG = {
  cloudName: "demo",
  apiKey: "contract-key",
  apiSecret: "contract-secret",
};

describeStorageContract("cloudinary", (mode) => {
  state.current = { ...state.current, mode };
  return { provider: createCloudinaryProvider(CONFIG) };
});

describe("readCloudinaryConfig", () => {
  it("needs the three credentials", () => {
    expect(
      readCloudinaryConfig({
        CLOUDINARY_CLOUD_NAME: "demo",
        CLOUDINARY_API_KEY: "contract-key",
        CLOUDINARY_API_SECRET: "contract-secret",
      }),
    ).toEqual(CONFIG);
    expect(
      readCloudinaryConfig({
        CLOUDINARY_CLOUD_NAME: "demo",
        CLOUDINARY_API_KEY: " ",
        CLOUDINARY_API_SECRET: "contract-secret",
      }),
    ).toBeNull();
  });
});
