import { describe, expect, it } from "vitest";
import {
  SHARE_SLUG_INDEX_NAME,
  SHARE_SLUG_TARGET_INDEX_NAME,
  ShareSlug,
} from "./shareSlugs";

describe("share slugs schema", () => {
  it("enforces one claim per kind, scope and slug", () => {
    const unique = ShareSlug.schema
      .indexes()
      .find(([, options]) => options?.name === SHARE_SLUG_INDEX_NAME);
    expect(unique?.[0]).toEqual({ kind: 1, scope: 1, slug: 1 });
    expect(unique?.[1]?.unique).toBe(true);
  });

  it("indexes claims by target for releasing a project", () => {
    const byTarget = ShareSlug.schema
      .indexes()
      .find(([, options]) => options?.name === SHARE_SLUG_TARGET_INDEX_NAME);
    expect(byTarget?.[0]).toEqual({ kind: 1, targetId: 1 });
  });

  it("scopes organization claims to the empty scope", () => {
    expect(ShareSlug.schema.path("scope").options.default).toBe("");
  });
});
