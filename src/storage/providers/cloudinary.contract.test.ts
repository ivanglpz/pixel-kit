import { readFile } from "node:fs/promises";
import { describe, expect, it, vi } from "vitest";
import { describeStorageContract, type StorageResponseMode } from "../contract";
import { createCloudinaryProvider } from "./cloudinary";
import { readCloudinaryConfig } from "./cloudinary.config";

const UPLOAD_ROOT = "https://res.cloudinary.com/contract/image/upload/";

interface FakeCloudinaryState {
  mode: StorageResponseMode;
  objects: ReadonlyMap<string, Uint8Array<ArrayBuffer>>;
}

const fake = vi.hoisted(() => {
  const state: FakeCloudinaryState = { mode: "ok", objects: new Map() };
  const timeoutError = () =>
    Object.assign(new Error("Request Timeout"), { http_code: 499 });
  const describeTransformation = (transformation: unknown): string =>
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
      : "";
  const v2 = {
    config: () => undefined,
    url: (key: string, options: { readonly transformation?: unknown }) => {
      const transformation = describeTransformation(options.transformation);
      return `https://res.cloudinary.com/contract/image/upload/${transformation === "" ? "" : `${transformation}/`}${key}`;
    },
    uploader: {
      upload: async (
        filePath: string,
        options: { readonly public_id: string },
      ) => {
        if (state.mode === "timeout") throw timeoutError();
        const bytes = new Uint8Array(await readFile(filePath));
        state.objects = new Map([...state.objects, [options.public_id, bytes]]);
        return {
          public_id: options.public_id,
          secure_url: `https://res.cloudinary.com/contract/image/upload/${options.public_id}`,
          width: 1,
          height: 1,
          bytes: bytes.length,
          format: "png",
        };
      },
    },
    api: {
      delete_resources: async (keys: readonly string[]) => {
        if (state.mode === "timeout") throw timeoutError();
        const deleted = Object.fromEntries(
          keys.map((key) => [
            key,
            state.objects.has(key) ? "deleted" : "not_found",
          ]),
        );
        state.objects = new Map(
          [...state.objects].filter(([key]) => !keys.includes(key)),
        );
        return { deleted };
      },
    },
  };
  return { state, v2 };
});

vi.mock("cloudinary", () => ({ v2: fake.v2 }));

function serveFromStore(input: string | URL | Request): Promise<Response> {
  if (fake.state.mode === "timeout") {
    return Promise.reject(
      new DOMException("The operation timed out", "TimeoutError"),
    );
  }
  const url = input instanceof Request ? input.url : String(input);
  const bytes = url.startsWith(UPLOAD_ROOT)
    ? fake.state.objects.get(url.slice(UPLOAD_ROOT.length))
    : undefined;
  return Promise.resolve(
    bytes === undefined
      ? new Response(null, { status: 404 })
      : new Response(bytes, { headers: { "content-type": "image/png" } }),
  );
}

vi.stubGlobal("fetch", serveFromStore);

const CONFIG = {
  cloudName: "contract",
  apiKey: "contract-key",
  apiSecret: "contract-secret",
};

describeStorageContract("cloudinary", (mode) => {
  fake.state.mode = mode;
  return { provider: createCloudinaryProvider(CONFIG) };
});

describe("readCloudinaryConfig", () => {
  it("needs the three credentials", () => {
    expect(
      readCloudinaryConfig({
        CLOUDINARY_CLOUD_NAME: "contract",
        CLOUDINARY_API_KEY: "contract-key",
        CLOUDINARY_API_SECRET: "contract-secret",
      }),
    ).toEqual(CONFIG);
    expect(
      readCloudinaryConfig({
        CLOUDINARY_CLOUD_NAME: "contract",
        CLOUDINARY_API_KEY: " ",
        CLOUDINARY_API_SECRET: "contract-secret",
      }),
    ).toBeNull();
  });
});
