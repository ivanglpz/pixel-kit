import { describe, expect, it } from "vitest";
import { buildProjectActions } from "./projectList";

function actionIds(role: Parameters<typeof buildProjectActions>[0]) {
  return buildProjectActions(role, false)
    .flat()
    .map((action) => action.id);
}

describe("buildProjectActions", () => {
  it("gives a viewer only open and copy actions", () => {
    expect(actionIds("viewer")).toEqual(["open", "open-new-tab", "copy-link"]);
  });

  it.each(["editor", "admin", "owner"] as const)(
    "gives %s every action",
    (role) => {
      expect(actionIds(role)).toEqual([
        "open",
        "open-new-tab",
        "rename",
        "duplicate",
        "toggle-public",
        "copy-link",
        "delete",
      ]);
    },
  );
});
