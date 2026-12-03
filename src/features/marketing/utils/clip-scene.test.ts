import { describe, expect, it } from "vitest";
import {
  click,
  drag,
  move,
  pause,
  press,
  RIPPLE_TICKS,
  sceneFrame,
  sceneLength,
  type,
  ZOOM_HOLD,
  type ClipScript,
} from "./clip-scene";

const ORIGIN = { x: 0, y: 0 };

const SCRIPT: ClipScript<number> = {
  start: ORIGIN,
  world: 0,
  steps: [
    move<number>({ x: 10, y: 20 }, 10),
    click<number>((world) => world + 1),
    press<number>(["W"]),
    pause<number>(5),
  ],
};

describe("sceneFrame", () => {
  it("starts at the script start and ends the move on its target", () => {
    expect(sceneFrame(SCRIPT, 0).cursor).toEqual(ORIGIN);
    expect(sceneFrame(SCRIPT, 10).cursor).toEqual({ x: 10, y: 20 });
  });

  it("applies a click, presses the cursor and zooms toward it", () => {
    const frame = sceneFrame(SCRIPT, 11);
    expect(frame.world).toBe(1);
    expect(frame.isPressed).toBe(true);
    expect(frame.zoom).toEqual({ x: 10, y: 20 });
    expect(frame.ripple).toBeCloseTo(1 / RIPPLE_TICKS);
  });

  it("shows the pressed keys", () => {
    expect(sceneFrame(SCRIPT, 23).keys).toEqual(["W"]);
  });

  it("hides cursor effects, keys and zoom once the scene ends", () => {
    const frame = sceneFrame(SCRIPT, sceneLength(SCRIPT.steps));
    expect(frame.isDone).toBe(true);
    expect(frame.world).toBe(1);
    expect(frame.zoom).toBeNull();
    expect(frame.keys).toBeNull();
    expect(frame.ripple).toBeNull();
    expect(frame.isPressed).toBe(false);
  });
});

describe("sceneFrame scripted worlds", () => {
  it("lets the click zoom and ripple expire", () => {
    const script: ClipScript<number> = {
      start: ORIGIN,
      world: 0,
      steps: [click<number>(), pause<number>(100)],
    };
    expect(sceneFrame(script, ZOOM_HOLD - 1).zoom).toEqual(ORIGIN);
    expect(sceneFrame(script, ZOOM_HOLD).zoom).toBeNull();
    expect(sceneFrame(script, RIPPLE_TICKS).ripple).toBeNull();
  });

  it("passes the drag progress and cursor to the world", () => {
    const script: ClipScript<number> = {
      start: ORIGIN,
      world: 0,
      steps: [
        drag<number>({ x: 10, y: 0 }, (_world, progress) => progress, 10),
      ],
    };
    const frame = sceneFrame(script, 5);
    expect(frame.world).toBeCloseTo(0.5);
    expect(frame.cursor.x).toBeCloseTo(5);
    expect(frame.isPressed).toBe(true);
  });

  it("types the text a few characters at a time", () => {
    const script: ClipScript<string> = {
      start: ORIGIN,
      world: "",
      steps: [type<string>("abc", (_world, typed) => typed)],
    };
    expect(sceneFrame(script, 1).world).toBe("a");
    expect(sceneFrame(script, sceneLength(script.steps)).world).toBe("abc");
  });
});
