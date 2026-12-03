import { describe, expect, it } from "vitest";
import {
  ASSET_MAX_BYTES,
  ASSET_PAGE_SIZE,
  buildAssetKey,
  canWriteAssets,
  decideAssetDeletion,
  parseAssetListQuery,
  parseLegacyPhoto,
  selectKeysToRemove,
  uniqueStorageObjects,
  validateAssetUpload,
} from "./assets";

const PROJECT_ID = "65a1b2c3d4e5f6a7b8c9d0e1";
const ORGANIZATION_ID = "65a1b2c3d4e5f6a7b8c9d0e2";
const ASSET_ID = "65a1b2c3d4e5f6a7b8c9d0e3";
const OTHER_ASSET_ID = "65a1b2c3d4e5f6a7b8c9d0e4";
const USER_ID = "65a1b2c3d4e5f6a7b8c9d0e5";

describe("validateAssetUpload", () => {
  it("accepts a 900 KB png", () => {
    expect(
      validateAssetUpload({ mimeType: "image/png", sizeBytes: 900 * 1024 }),
    ).toEqual({ kind: "valid", mimeType: "image/png" });
  });

  it("rejects one byte over 1 MB as too-large", () => {
    expect(
      validateAssetUpload({
        mimeType: "image/png",
        sizeBytes: ASSET_MAX_BYTES + 1,
      }),
    ).toEqual({ kind: "invalid", reason: "too-large" });
  });

  it("rejects an empty file", () => {
    expect(
      validateAssetUpload({ mimeType: "image/png", sizeBytes: 0 }),
    ).toEqual({ kind: "invalid", reason: "empty" });
  });

  it.each(["image/svg+xml", "application/pdf"])(
    "rejects %s as unsupported-type",
    (mimeType) => {
      expect(validateAssetUpload({ mimeType, sizeBytes: 10 })).toEqual({
        kind: "invalid",
        reason: "unsupported-type",
      });
    },
  );
});

describe("buildAssetKey", () => {
  it("builds the key from the project and the asset id", () => {
    expect(buildAssetKey(PROJECT_ID, ASSET_ID)).toBe(
      `app/pixelkit/projects/${PROJECT_ID}/assets/${ASSET_ID}`,
    );
  });

  it("gives two assets with the same file name different keys", () => {
    expect(buildAssetKey(PROJECT_ID, ASSET_ID)).not.toBe(
      buildAssetKey(PROJECT_ID, OTHER_ASSET_ID),
    );
  });
});

describe("parseAssetListQuery", () => {
  it("defaults the limit to the page size", () => {
    const parsed = parseAssetListQuery({ projectId: PROJECT_ID });
    expect(parsed.kind === "valid" && parsed.value.limit).toBe(ASSET_PAGE_SIZE);
  });

  it("rejects a limit above the maximum", () => {
    expect(
      parseAssetListQuery({ projectId: PROJECT_ID, limit: "500" }),
    ).toEqual({ kind: "invalid", problem: "limit-out-of-range" });
  });

  it("uses the project scope when only projectId is given", () => {
    const parsed = parseAssetListQuery({ projectId: PROJECT_ID });
    expect(parsed.kind === "valid" && parsed.value.scope).toEqual({
      kind: "project",
      projectId: PROJECT_ID,
    });
  });

  it("uses the organization scope filtered by project when both are given", () => {
    const parsed = parseAssetListQuery({
      organizationId: ORGANIZATION_ID,
      projectId: PROJECT_ID,
    });
    expect(parsed.kind === "valid" && parsed.value.scope).toEqual({
      kind: "organization",
      organizationId: ORGANIZATION_ID,
      projectId: PROJECT_ID,
    });
  });

  it("rejects an unknown sort", () => {
    expect(parseAssetListQuery({ projectId: PROJECT_ID, sort: "foo" })).toEqual(
      { kind: "invalid", problem: "invalid-sort" },
    );
  });

  it("rejects an id that is not an ObjectId", () => {
    expect(parseAssetListQuery({ projectId: "not-an-id" })).toEqual({
      kind: "invalid",
      problem: "invalid-id",
    });
  });
});

describe("decideAssetDeletion", () => {
  it("deletes for a member who can write", () => {
    expect(decideAssetDeletion({ kind: "member", canWrite: true })).toBe(
      "delete",
    );
  });

  it("forbids a member who can't write", () => {
    expect(decideAssetDeletion({ kind: "member", canWrite: false })).toBe(
      "forbidden",
    );
  });

  it("answers not-found to a non-member and to a missing organization", () => {
    expect(decideAssetDeletion({ kind: "not-member" })).toBe("not-found");
    expect(decideAssetDeletion({ kind: "not-found" })).toBe("not-found");
  });
});

describe("canWriteAssets", () => {
  it.each(["owner", "admin", "editor", "member"])("lets %s write", (role) => {
    expect(canWriteAssets(role)).toBe(true);
  });

  it.each(["viewer", "developer", "designer", "commenter"])(
    "doesn't let %s write",
    (role) => {
      expect(canWriteAssets(role)).toBe(false);
    },
  );
});

describe("selectKeysToRemove", () => {
  it("keeps a key another asset still uses and removes the rest", () => {
    expect(
      selectKeysToRemove(
        [
          { provider: "cloudinary", storageKey: "shared" },
          { provider: "cloudinary", storageKey: "alone" },
        ],
        [{ provider: "cloudinary", storageKey: "shared" }],
      ),
    ).toEqual([{ provider: "cloudinary", keys: ["alone"] }]);
  });
});

const photo = {
  _id: ASSET_ID,
  projectId: PROJECT_ID,
  createdBy: USER_ID,
  name: "logo.png",
  url: "https://res.cloudinary.com/demo/image/upload/logo.png?v=1",
  mimeType: "image/png",
  size: 2048,
  width: 100,
  height: 50,
  type: "PUBLIC",
  cloudinaryPublicId: "app/pixelkit/projects/p/photos/logo",
  createdAt: new Date("2025-01-01T00:00:00.000Z"),
};

describe("parseLegacyPhoto", () => {
  it("maps a complete photo to a draft with the same id", () => {
    expect(parseLegacyPhoto(photo)).toEqual({
      kind: "draft",
      draft: {
        _id: ASSET_ID,
        projectId: PROJECT_ID,
        uploadedBy: USER_ID,
        purpose: "upload",
        provider: "cloudinary",
        storageKey: "app/pixelkit/projects/p/photos/logo",
        url: photo.url,
        name: "logo.png",
        mimeType: "image/png",
        sizeBytes: 2048,
        width: 100,
        height: 50,
        createdAt: photo.createdAt,
      },
    });
  });

  it("maps a PREVIEW photo to a thumbnail", () => {
    const parsed = parseLegacyPhoto({ ...photo, type: "PREVIEW" });
    expect(parsed.kind === "draft" && parsed.draft.purpose).toBe("thumbnail");
  });

});

describe("parseLegacyPhoto unreadable photos", () => {
  it("reports a photo without cloudinaryPublicId as unreadable", () => {
    expect(
      parseLegacyPhoto({ ...photo, cloudinaryPublicId: undefined }).kind,
    ).toBe("unreadable");
  });

  it("reports a photo with an invalid projectId as unreadable", () => {
    expect(parseLegacyPhoto({ ...photo, projectId: "nope" }).kind).toBe(
      "unreadable",
    );
  });
});

describe("uniqueStorageObjects", () => {
  it("keeps the first asset per stored object so a remix copies each file once", () => {
    expect(
      uniqueStorageObjects([
        { provider: "cloudinary", storageKey: "photo", name: "first" },
        { provider: "cloudinary", storageKey: "photo", name: "again" },
        { provider: "cloudinary", storageKey: "logo", name: "logo" },
      ]),
    ).toEqual([
      { provider: "cloudinary", storageKey: "photo", name: "first" },
      { provider: "cloudinary", storageKey: "logo", name: "logo" },
    ]);
  });
});
