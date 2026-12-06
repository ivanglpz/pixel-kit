import { describe, expect, it } from "vitest";
import type { OrganizationSummary } from "@/domain/organizations";
import { readAuthNext } from "@/domain/auth-next";
import {
  buildConnectProjectHref,
  buildEmbedUrl,
  buildGuestHref,
  buildGuestKeepHref,
  buildGuestProjectHref,
  buildHomeHref,
  buildMembersHref,
  buildNewProjectHref,
  isEmbedPath,
  buildOrganizationHref,
  buildOrganizationSettingsHref,
  buildProjectsHref,
  buildPublicGalleryHref,
  galleryRemixHref,
  isGuestKeepRequest,
  mcpCtaHref,
  readConnectProjectId,
  readOrganizationIdParam,
  remixEntryHref,
  resolveHomeOrganization,
  toConnectReturnPath,
} from "./routes";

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

    expect(buildGuestProjectHref(id, "direct")).toBe(`/guest?project=${id}`);
    expect(buildGuestProjectHref(id, "gallery")).toBe(
      `/guest?project=${id}&from=gallery`,
    );
    expect(buildGuestHref()).toBe("/guest");
  });
});

const REMIX_PROJECT_ID = "65b1c2d3e4f5a6b7c8d9e0f1";

describe("remixEntryHref", () => {
  it("opens the remix route directly with a session", () => {
    expect(remixEntryHref(REMIX_PROJECT_ID, "signed-in")).toBe(
      `/app/remix/${REMIX_PROJECT_ID}`,
    );
  });

  it("opens the guest editor with the remix for a visitor without session", () => {
    expect(remixEntryHref(REMIX_PROJECT_ID, "signed-out")).toBe(
      `/guest?remix=${REMIX_PROJECT_ID}`,
    );
  });
});

describe("remixEntryHref with the connect goal", () => {
  it("opens the remix that continues to the connect step with a session", () => {
    expect(remixEntryHref(REMIX_PROJECT_ID, "signed-in", "connect")).toBe(
      `/app/remix/${REMIX_PROJECT_ID}/connect`,
    );
  });

  it("asks a visitor to log in and come back to the same remix", () => {
    const href = remixEntryHref(REMIX_PROJECT_ID, "signed-out", "connect");
    expect(href).toBe(
      `/login?next=${encodeURIComponent(`/app/remix/${REMIX_PROJECT_ID}/connect`)}`,
    );
    expect(
      readAuthNext(new URL(href, "https://x.test").searchParams.get("next")),
    ).toBe(`/app/remix/${REMIX_PROJECT_ID}/connect`);
  });
});

describe("connect project href", () => {
  it("carries the remixed project to the connect step", () => {
    const href = buildConnectProjectHref(REMIX_PROJECT_ID);
    expect(href).toBe(`/app/connect?project=${REMIX_PROJECT_ID}`);
    expect(
      readConnectProjectId(
        Object.fromEntries(new URL(href, "https://x.test").searchParams),
      ),
    ).toBe(REMIX_PROJECT_ID);
  });

  it("ignores anything that is not a project id", () => {
    expect(readConnectProjectId({ project: "../etc" })).toBeNull();
    expect(readConnectProjectId({})).toBeNull();
    expect(readConnectProjectId({ project: [REMIX_PROJECT_ID] })).toBeNull();
  });
});

describe("galleryRemixHref", () => {
  it("opens the guest copy of a gallery design marked as a gallery visit", () => {
    expect(galleryRemixHref(REMIX_PROJECT_ID)).toBe(
      `/guest?remix=${REMIX_PROJECT_ID}&from=gallery`,
    );
  });
});

describe("toConnectReturnPath", () => {
  it("keeps app paths and sends anything else to the app home", () => {
    expect(toConnectReturnPath("/app/org-1/projects?tab=recent")).toBe(
      "/app/org-1/projects?tab=recent",
    );
    expect(toConnectReturnPath("/es/app/org-1")).toBe("/es/app/org-1");
    expect(toConnectReturnPath("//evil.com")).toBe("/app");
    expect(toConnectReturnPath("https://evil.com/app")).toBe("/app");
    expect(toConnectReturnPath("/\\evil.com")).toBe("/app");
    expect(toConnectReturnPath("/login")).toBe("/app");
    expect(toConnectReturnPath("")).toBe("/app");
    expect(toConnectReturnPath(["/app"])).toBe("/app");
  });
});

describe("mcpCtaHref", () => {
  it("takes a signed-in user straight to connect their AI", () => {
    expect(mcpCtaHref("signed-in")).toBe("/app/connect");
  });

  it("sends a signed-out visitor to log in and come back to connect", () => {
    expect(mcpCtaHref("signed-out")).toBe("/login?next=%2Fapp%2Fconnect");
  });
});

describe("buildEmbedUrl", () => {
  it("builds the viewer link without a prefix in the default language", () => {
    expect(buildEmbedUrl("https://pixel.test", "v1.a.b", "en")).toBe(
      "https://pixel.test/embed/v1.a.b",
    );
  });

  it("prefixes the Spanish viewer link", () => {
    expect(buildEmbedUrl("https://pixel.test", "v1.a.b", "es")).toBe(
      "https://pixel.test/es/embed/v1.a.b",
    );
  });
});

describe("isEmbedPath", () => {
  it("matches the viewer in both languages", () => {
    expect(isEmbedPath("/embed/v1.a.b")).toBe(true);
    expect(isEmbedPath("/es/embed/v1.a.b")).toBe(true);
  });

  it("does not match other routes that start with the same letters", () => {
    expect(isEmbedPath("/embedding")).toBe(false);
    expect(isEmbedPath("/")).toBe(false);
    expect(isEmbedPath("/es/app")).toBe(false);
  });
});
