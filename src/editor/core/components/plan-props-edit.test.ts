import { describe, expect, it } from "vitest";
import { instanceChildId } from "@/editor/core/components/address";
import { planPropsEdit } from "@/editor/core/components/plan-props-edit";

const TITLE_ID = instanceChildId("card", "title");
const ICON_ID = instanceChildId("card", "row>icon");

describe("planPropsEdit", () => {
  it("sends stored ids to setProps and virtual ids to one setOverrides per instance", () => {
    const plan = planPropsEdit("page", ["frame", TITLE_ID, ICON_ID], {
      fillColor: "#ff0000",
    });

    expect(plan).toEqual({
      kind: "ok",
      commands: [
        {
          kind: "setProps",
          pageId: "page",
          nodeIds: ["frame"],
          props: { fillColor: "#ff0000" },
        },
        {
          kind: "setOverrides",
          pageId: "page",
          instanceId: "card",
          set: [
            { path: "title", prop: "fillColor", value: "#ff0000" },
            { path: "row>icon", prop: "fillColor", value: "#ff0000" },
          ],
          clear: [],
        },
      ],
    });
  });

  it("rejects a prop that can't be overridden on a virtual id", () => {
    expect(planPropsEdit("page", [TITLE_ID], { width: 200 })).toEqual({
      kind: "rejected",
      reason: "not-overridable",
    });
    expect(planPropsEdit("page", [TITLE_ID], { x: 10 })).toEqual({
      kind: "rejected",
      reason: "not-overridable",
    });
  });
});
