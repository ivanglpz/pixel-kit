export const SCENE_TICK_MS = 30;

export const MOVE_TICKS = 22;
export const CLICK_TICKS = 12;
export const DRAG_TICKS = 34;
export const KEYS_TICKS = 16;
export const TICKS_PER_CHAR = 2;
export const KEYS_HOLD = 42;
export const ZOOM_HOLD = 64;
export const RIPPLE_TICKS = 16;
export const ZOOM_SCALE = 1.28;

const PRESS_TICKS = 6;

export interface ScenePoint {
  readonly x: number;
  readonly y: number;
}

export type WorldUpdate<W> = (world: W) => W;

export type ClipStep<W> =
  | { readonly kind: "pause"; readonly ticks: number }
  | { readonly kind: "move"; readonly to: ScenePoint; readonly ticks: number }
  | {
      readonly kind: "click";
      readonly update: WorldUpdate<W>;
      readonly zoom: boolean;
    }
  | {
      readonly kind: "drag";
      readonly to: ScenePoint;
      readonly ticks: number;
      readonly zoom: boolean;
      readonly update: (world: W, progress: number, cursor: ScenePoint) => W;
    }
  | {
      readonly kind: "keys";
      readonly keys: readonly string[];
      readonly hold: number;
      readonly update: WorldUpdate<W>;
    }
  | {
      readonly kind: "type";
      readonly text: string;
      readonly update: (world: W, typed: string) => W;
    }
  | {
      readonly kind: "animate";
      readonly ticks: number;
      readonly update: (world: W, progress: number) => W;
    };

export interface ClipScript<W> {
  readonly start: ScenePoint;
  readonly world: W;
  readonly steps: readonly ClipStep<W>[];
}

export interface ClipFrame<W> {
  readonly cursor: ScenePoint;
  readonly isPressed: boolean;
  readonly ripple: number | null;
  readonly zoom: ScenePoint | null;
  readonly keys: readonly string[] | null;
  readonly world: W;
  readonly isDone: boolean;
}

export const keep = <W>(world: W): W => world;

export const pause = <W>(ticks: number): ClipStep<W> => ({
  kind: "pause",
  ticks,
});

export const move = <W>(to: ScenePoint, ticks = MOVE_TICKS): ClipStep<W> => ({
  kind: "move",
  to,
  ticks,
});

export const click = <W>(
  update: WorldUpdate<W> = keep,
  zoom = true,
): ClipStep<W> => ({ kind: "click", update, zoom });

export const drag = <W>(
  to: ScenePoint,
  update: (world: W, progress: number, cursor: ScenePoint) => W,
  ticks = DRAG_TICKS,
  zoom = true,
): ClipStep<W> => ({ kind: "drag", to, ticks, zoom, update });

export const press = <W>(
  keys: readonly string[],
  update: WorldUpdate<W> = keep,
  hold = KEYS_HOLD,
): ClipStep<W> => ({ kind: "keys", keys, hold, update });

export const type = <W>(
  text: string,
  update: (world: W, typed: string) => W,
): ClipStep<W> => ({ kind: "type", text, update });

export const animate = <W>(
  ticks: number,
  update: (world: W, progress: number) => W,
): ClipStep<W> => ({ kind: "animate", ticks, update });

export function createSteps<W>() {
  return {
    pause: pause<W>,
    move: move<W>,
    click: click<W>,
    drag: drag<W>,
    press: press<W>,
    type: type<W>,
    animate: animate<W>,
    set: (update: WorldUpdate<W>) => animate<W>(1, (world) => update(world)),
  };
}

export function stepTicks<W>(step: ClipStep<W>): number {
  switch (step.kind) {
    case "pause":
    case "move":
    case "drag":
    case "animate":
      return step.ticks;
    case "click":
      return CLICK_TICKS;
    case "keys":
      return KEYS_TICKS;
    case "type":
      return step.text.length * TICKS_PER_CHAR;
  }
}

export function sceneLength<W>(steps: readonly ClipStep<W>[]): number {
  return steps.reduce((total, step) => total + stepTicks(step), 0);
}

export function ease(progress: number): number {
  return progress < 0.5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2;
}

export function lerp(from: number, to: number, progress: number): number {
  return from + (to - from) * progress;
}

export function lerpPoint(
  from: ScenePoint,
  to: ScenePoint,
  progress: number,
): ScenePoint {
  return { x: lerp(from.x, to.x, progress), y: lerp(from.y, to.y, progress) };
}

interface PlayState<W> {
  readonly cursor: ScenePoint;
  readonly isPressed: boolean;
  readonly clickedAt: number | null;
  readonly zoomAt: ScenePoint | null;
  readonly zoomUntil: number;
  readonly keys: readonly string[] | null;
  readonly keysUntil: number;
  readonly world: W;
}

function applyClick<W>(
  state: PlayState<W>,
  step: Extract<ClipStep<W>, { readonly kind: "click" }>,
  start: number,
  elapsed: number,
): PlayState<W> {
  return {
    ...state,
    isPressed: elapsed < PRESS_TICKS,
    clickedAt: start,
    zoomAt: step.zoom ? state.cursor : state.zoomAt,
    zoomUntil: step.zoom ? start + ZOOM_HOLD : state.zoomUntil,
    world: step.update(state.world),
  };
}

function applyDrag<W>(
  state: PlayState<W>,
  step: Extract<ClipStep<W>, { readonly kind: "drag" }>,
  start: number,
  elapsed: number,
): PlayState<W> {
  const ticks = stepTicks(step);
  const progress = ticks === 0 ? 1 : elapsed / ticks;
  const cursor = lerpPoint(state.cursor, step.to, ease(progress));
  return {
    ...state,
    isPressed: elapsed < ticks,
    cursor,
    zoomAt: step.zoom ? lerpPoint(state.cursor, step.to, 0.5) : state.zoomAt,
    zoomUntil: step.zoom ? start + ticks + ZOOM_HOLD : state.zoomUntil,
    world: step.update(state.world, ease(progress), cursor),
  };
}

function applyKeys<W>(
  state: PlayState<W>,
  step: Extract<ClipStep<W>, { readonly kind: "keys" }>,
  start: number,
): PlayState<W> {
  return {
    ...state,
    isPressed: false,
    keys: step.keys,
    keysUntil: start + step.hold,
    world: step.update(state.world),
  };
}

function applyType<W>(
  state: PlayState<W>,
  step: Extract<ClipStep<W>, { readonly kind: "type" }>,
  elapsed: number,
): PlayState<W> {
  return {
    ...state,
    isPressed: false,
    world: step.update(
      state.world,
      step.text.slice(0, Math.ceil(elapsed / TICKS_PER_CHAR)),
    ),
  };
}

function applyStep<W>(
  state: PlayState<W>,
  step: ClipStep<W>,
  start: number,
  elapsed: number,
): PlayState<W> {
  const ticks = stepTicks(step);
  const progress = ticks === 0 ? 1 : elapsed / ticks;
  switch (step.kind) {
    case "pause":
      return { ...state, isPressed: false };
    case "move":
      return {
        ...state,
        isPressed: false,
        zoomUntil: Math.min(state.zoomUntil, start),
        cursor: lerpPoint(state.cursor, step.to, ease(progress)),
      };
    case "click":
      return applyClick(state, step, start, elapsed);
    case "drag":
      return applyDrag(state, step, start, elapsed);
    case "keys":
      return applyKeys(state, step, start);
    case "type":
      return applyType(state, step, elapsed);
    case "animate":
      return {
        ...state,
        isPressed: false,
        world: step.update(state.world, ease(progress)),
      };
  }
}

function initialPlayState<W>(script: ClipScript<W>): PlayState<W> {
  return {
    cursor: script.start,
    isPressed: false,
    clickedAt: null,
    zoomAt: null,
    zoomUntil: 0,
    keys: null,
    keysUntil: 0,
    world: script.world,
  };
}

function playUntil<W>(script: ClipScript<W>, tick: number): PlayState<W> {
  const { state } = script.steps.reduce(
    (acc, step) => {
      if (acc.time >= tick) return acc;
      const ticks = stepTicks(step);
      const elapsed = Math.min(tick - acc.time, ticks);
      return {
        state: applyStep(acc.state, step, acc.time, elapsed),
        time: acc.time + ticks,
      };
    },
    { state: initialPlayState(script), time: 0 },
  );
  return state;
}

export function sceneFrame<W>(
  script: ClipScript<W>,
  tick: number,
): ClipFrame<W> {
  const state = playUntil(script, tick);
  const isDone = tick >= sceneLength(script.steps);
  const rippleAge = state.clickedAt === null ? null : tick - state.clickedAt;
  return {
    cursor: state.cursor,
    isPressed: !isDone && state.isPressed,
    ripple:
      !isDone && rippleAge !== null && rippleAge < RIPPLE_TICKS
        ? rippleAge / RIPPLE_TICKS
        : null,
    zoom: !isDone && tick < state.zoomUntil ? state.zoomAt : null,
    keys: !isDone && tick < state.keysUntil ? state.keys : null,
    world: state.world,
    isDone,
  };
}
