import { describe, expect, it } from "vitest";
import {
  sceneFrame,
  sceneLength,
  SCENE_TICK_MS,
  ZOOM_SCALE,
  type ClipFrame,
} from "./clip-scene";
import { clipScript, TOKEN_NAME, VARIABLE_NAME } from "./clip-scripts";
import { DEFAULT_CAMERA, findLayer, type EditorWorld } from "./clip-world";
import { CLIPS, type ClipId } from "./docs-clips";
import { SCENE_EXAMPLE_TOKEN } from "./mcp-scene";

const COPY = { text: "Hello" };

function finalWorld(id: ClipId): EditorWorld {
  const script = clipScript(id, COPY);
  return sceneFrame(script, sceneLength(script.steps)).world;
}

function visibleCursor(frame: ClipFrame<EditorWorld>) {
  const { cursor, zoom } = frame;
  if (zoom === null) return cursor;
  return {
    x: zoom.x + ZOOM_SCALE * (cursor.x - zoom.x),
    y: zoom.y + ZOOM_SCALE * (cursor.y - zoom.y),
  };
}

describe("clipScript", () => {
  it.each(CLIPS.map((clip) => clip.id))("keeps %s short", (id) => {
    const ms = sceneLength(clipScript(id, COPY).steps) * SCENE_TICK_MS;
    expect(ms).toBeGreaterThanOrEqual(4000);
    expect(ms).toBeLessThanOrEqual(20000);
  });

  it.each(CLIPS.map((clip) => clip.id))(
    "keeps the cursor of %s on the stage",
    (id) => {
      const script = clipScript(id, COPY);
      const ticks = Array.from(
        { length: sceneLength(script.steps) + 1 },
        (_value, tick) => tick,
      );
      const offStage = ticks.filter((tick) => {
        const frame = sceneFrame(script, tick);
        if (frame.isDone) return false;
        const point = visibleCursor(frame);
        return point.x < 0 || point.x > 100 || point.y < 0 || point.y > 100;
      });
      expect(offStage, `${id} off stage at ticks`).toEqual([]);
    },
  );
});

describe("clipScript final worlds", () => {
  it("ends each create clip with its layer", () => {
    expect(finalWorld("frame").layers.map((layer) => layer.kind)).toEqual([
      "frame",
    ]);
    expect(findLayer(finalWorld("text"), "text")?.text).toBe(COPY.text);
    expect(
      finalWorld("icon").layers.some((layer) => layer.kind === "icon"),
    ).toBe(true);
    expect(finalWorld("icon").popover).toBe("none");
  });

  it("ends the variable clips with the variable created, bound and switched", () => {
    expect(
      finalWorld("variables-create").variables.map((variable) => variable.name),
    ).toContain(VARIABLE_NAME);
    expect(findLayer(finalWorld("variables-use"), "card")).toMatchObject({
      fillVar: "brand",
      radiusVar: "radius-lg",
    });
    expect(finalWorld("variables-combine").mode).toBe("dark");
  });

  it("ends the view and edit clips in their final state", () => {
    expect(finalWorld("zoom-pan").camera).toEqual(DEFAULT_CAMERA);
    expect(findLayer(finalWorld("group"), "group")?.isAutoLayout).toBe(true);
    expect(findLayer(finalWorld("duplicate"), "copy")).not.toBeNull();
    expect(findLayer(finalWorld("duplicate"), "pasted")).toBeNull();
  });
});

describe("clipScript final share worlds", () => {
  it("ends the share clips with the result visible", () => {
    expect(finalWorld("export")).toMatchObject({
      toast: "exported",
      exportScale: "2x",
    });
    expect(finalWorld("share")).toMatchObject({
      isPublic: true,
      copied: "link",
    });
    expect(finalWorld("remix")).toMatchObject({
      screen: "editor",
      toast: "remixed",
    });
  });

  it("ends the token clip with the token created and copied", () => {
    expect(finalWorld("mcp-token")).toMatchObject({
      screen: "settings",
      settingsSection: "tokens",
      tokenName: TOKEN_NAME,
      token: SCENE_EXAMPLE_TOKEN,
      copied: "token",
    });
  });
});
