import { describe, expect, it } from "vitest";
import { NO_DETAILS_PATCH } from "@/db/ports/records";
import { detailFields } from "./projects";

describe("detailFields cover page", () => {
  it("writes nothing for an untouched patch", () => {
    expect(detailFields(NO_DETAILS_PATCH)).toEqual({});
  });

  it("writes the chosen cover page", () => {
    expect(
      detailFields({
        ...NO_DETAILS_PATCH,
        coverPage: { kind: "set", pageId: "page-2" },
      }),
    ).toEqual({ coverPageId: "page-2" });
  });

  it("writes null to go back to the automatic cover", () => {
    expect(
      detailFields({
        ...NO_DETAILS_PATCH,
        coverPage: { kind: "set", pageId: null },
      }),
    ).toEqual({ coverPageId: null });
  });

  it("keeps writing the other details next to the cover", () => {
    expect(
      detailFields({
        ...NO_DETAILS_PATCH,
        name: "Renamed",
        isPublic: false,
        coverPage: { kind: "set", pageId: "page-2" },
      }),
    ).toEqual({ name: "Renamed", isPublic: false, coverPageId: "page-2" });
  });
});
