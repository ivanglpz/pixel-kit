import { AxiosError, AxiosHeaders } from "axios";
import { afterEach, describe, expect, it, vi } from "vitest";
import { api } from "@/services/axios";
import {
  toOrganizationVisibility,
  updateOrganizationVisibility,
  VisibilityUpdateError,
} from "./organizations";

vi.mock("@/services/axios", () => ({ api: { put: vi.fn(), get: vi.fn() } }));

const INPUT = {
  organizationId: "o1",
  isPublic: true,
  slug: "acme",
  description: "",
  websiteUrl: "",
};

function rejection(status: number, data: unknown): AxiosError {
  return new AxiosError("rejected", "ERR_BAD_REQUEST", undefined, undefined, {
    status,
    statusText: "",
    data,
    headers: {},
    config: { headers: new AxiosHeaders() },
  });
}

afterEach(() => vi.clearAllMocks());

describe("toOrganizationVisibility", () => {
  it("reads the slug and when the next change is allowed", () => {
    expect(
      toOrganizationVisibility({
        data: {
          isPublic: true,
          slug: "acme",
          slugChangeAvailableAt: "2026-12-14T10:00:00.000Z",
          description: "",
          websiteUrl: "",
        },
      }),
    ).toMatchObject({
      slug: "acme",
      slugChangeAvailableAt: "2026-12-14T10:00:00.000Z",
    });
  });

  it("rejects a response without the cooldown field", () => {
    expect(() =>
      toOrganizationVisibility({
        data: { isPublic: true, slug: "acme", description: "", websiteUrl: "" },
      }),
    ).toThrow("unexpected shape");
  });
});

describe("updateOrganizationVisibility", () => {
  it("turns a cooldown rejection into an error with the date", async () => {
    vi.mocked(api.put).mockRejectedValue(
      rejection(409, { reason: "slug-cooldown", availableAt: "2026-12-14" }),
    );
    const error = await updateOrganizationVisibility(INPUT).catch(
      (caught: unknown) => caught,
    );
    expect(error).toBeInstanceOf(VisibilityUpdateError);
    expect(error).toMatchObject({
      reason: "slug-cooldown",
      availableAt: "2026-12-14",
    });
  });
});
