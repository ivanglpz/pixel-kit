import { describe, expect, it } from "vitest";
import type { OrganizationSummary } from "@/utils/organizations";
import { DEFAULT_ASSET_LIST_FILTERS } from "@/utils/assetList";
import {
  buildGuestHref,
  buildGuestKeepHref,
  buildGuestProjectHref,
  buildHomeHref,
  buildMembersHref,
  buildNewProjectHref,
  buildOrganizationAssetsHref,
  buildOrganizationHref,
  buildOrganizationSettingsHref,
  buildProjectsHref,
  buildPublicGalleryHref,
  isGuestKeepRequest,
  readOrganizationIdParam,
  resolveHomeOrganization,
} from "@/utils/organizationRoutes";

const FIRST_ID = "64b7f0c2a1b2c3d4e5f60718";
const SECOND_ID = "64b7f0c2a1b2c3d4e5f60719";
const FOREIGN_ID = "64b7f0c2a1b2c3d4e5f6071a";

const ORGANIZATIONS: readonly OrganizationSummary[] = [
  { _id: FIRST_ID, name: "Acme", role: "owner" },
  { _id: SECOND_ID, name: "Beta", role: "admin" },
];

describe("readOrganizationIdParam", () => {
  it("accepts a 24 hex ObjectId", () => {
    expect(readOrganizationIdParam(FIRST_ID)).toBe(FIRST_ID);
  });

  it.each([["settings"], ["project"], [[FIRST_ID]], [undefined]])(
    "rejects %j",
    (param) => {
      expect(readOrganizationIdParam(param)).toBeNull();
    },
  );
});

describe("resolveHomeOrganization", () => {
  it("prefers the last used organization while it is still in the list", () => {
    expect(resolveHomeOrganization(ORGANIZATIONS, SECOND_ID)).toBe(
      ORGANIZATIONS[1],
    );
  });

  it("falls back to the first one for a foreign or missing id", () => {
    expect(resolveHomeOrganization(ORGANIZATIONS, FOREIGN_ID)).toBe(
      ORGANIZATIONS[0],
    );
    expect(resolveHomeOrganization(ORGANIZATIONS, null)).toBe(ORGANIZATIONS[0]);
  });

  it("returns null without organizations", () => {
    expect(resolveHomeOrganization([], SECOND_ID)).toBeNull();
  });
});

describe("route builders", () => {
  it("build the exact paths", () => {
    expect(buildHomeHref()).toBe("/app");
    expect(buildOrganizationHref(FIRST_ID)).toBe(`/app/${FIRST_ID}`);
    expect(buildNewProjectHref(FIRST_ID)).toBe(`/app/${FIRST_ID}/projects/new`);
    expect(buildMembersHref(FIRST_ID)).toBe(
      `/app/${FIRST_ID}/settings/members`,
    );
    expect(buildOrganizationSettingsHref(FIRST_ID)).toBe(
      `/app/${FIRST_ID}/settings/general`,
    );
    expect(buildPublicGalleryHref("acme")).toBe("/o/acme");
  });
});

describe("buildOrganizationAssetsHref", () => {
  it("builds the bare path without filters or asset", () => {
    expect(buildOrganizationAssetsHref(FIRST_ID, null, null)).toBe(
      `/app/${FIRST_ID}/assets`,
    );
    expect(
      buildOrganizationAssetsHref(FIRST_ID, DEFAULT_ASSET_LIST_FILTERS, null),
    ).toBe(`/app/${FIRST_ID}/assets`);
  });

  it("writes the filters that differ from the defaults and the asset", () => {
    expect(
      buildOrganizationAssetsHref(
        FIRST_ID,
        { ...DEFAULT_ASSET_LIST_FILTERS, q: "logo", usage: "unused" },
        SECOND_ID,
      ),
    ).toBe(`/app/${FIRST_ID}/assets?q=logo&usage=unused&asset=${SECOND_ID}`);
  });
});

describe("buildProjectsHref", () => {
  it("links straight to the last organization so the click never bounces through /app", () => {
    expect(buildProjectsHref(FIRST_ID)).toBe(`/app/${FIRST_ID}`);
  });

  it("falls back to /app when no organization was visited yet", () => {
    expect(buildProjectsHref(null)).toBe("/app");
  });
});

describe("guest keep request", () => {
  it("lets /guest?keep=1 skip the import redirect and nothing else", () => {
    const href = buildGuestKeepHref();

    expect(href).toBe("/guest?keep=1");
    expect(isGuestKeepRequest(new URLSearchParams("keep=1"))).toBe(true);
    expect(isGuestKeepRequest(new URLSearchParams(""))).toBe(false);
    expect(isGuestKeepRequest(new URLSearchParams("keep=true"))).toBe(false);
  });
});

describe("guest project routes", () => {
  it("opens a local project by id and the list without one", () => {
    const id = "3f6c1a52-8d4b-4c1e-9a7f-2b5d6e8f0a13";

    expect(buildGuestProjectHref(id)).toBe(`/guest?project=${id}`);
    expect(buildGuestHref()).toBe("/guest");
  });
});
