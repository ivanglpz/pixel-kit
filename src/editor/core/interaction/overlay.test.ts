import { describe, expect, it } from "vitest";
import { createEditorCore } from "@/editor/core/session";
import {
  makeDoc,
  makeNode,
  makePage,
} from "@/editor/core/variables/test-fixtures";
import { buildOverlay } from "./overlay";

function coreWithCards() {
  return createEditorCore(
    makeDoc(
      [
        makePage("page", [
          makeNode("one", null, [], { width: 100, height: 50 }),
          makeNode("two", null, [], { width: 20, height: 20 }),
        ]),
      ],
      [],
    ),
  );
}

describe("buildOverlay", () => {
  it("draws an agent box for each marked layer", () => {
    const core = coreWithCards();
    core.markAgentChanges(["one", "two"]);

    const overlay = buildOverlay(core.getSnapshot(), {
      scene: null,
      isReadOnly: false,
    });

    const agent = overlay.boxes.filter((box) => box.style === "agent");
    expect(agent.map((box) => [box.width, box.height])).toEqual([
      [100, 50],
      [20, 20],
    ]);
  });

  it("skips marks whose layer no longer exists", () => {
    const core = coreWithCards();
    core.markAgentChanges(["gone"]);

    const overlay = buildOverlay(core.getSnapshot(), {
      scene: null,
      isReadOnly: false,
    });

    expect(overlay.boxes).toEqual([]);
  });

  it("draws no agent box once the marks are cleared", () => {
    const core = coreWithCards();
    core.markAgentChanges(["one"]);
    core.markAgentChanges([]);

    const overlay = buildOverlay(core.getSnapshot(), {
      scene: null,
      isReadOnly: true,
    });

    expect(overlay.boxes).toEqual([]);
  });
});
