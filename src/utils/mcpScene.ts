import type { ConnectClient } from "./accessTokens";

export const SCENE_CLIENTS = [
  "claude-code",
  "codex",
  "cursor",
] as const satisfies readonly ConnectClient[];

export type SceneClient = (typeof SCENE_CLIENTS)[number];

export const SCENE_EXAMPLE_TOKEN = "pk_example_7Hq2xV9mLr";

export type SceneTarget = "start" | "tab" | "copy" | "terminal";

export type SceneLineKind =
  | "command"
  | "file"
  | "code"
  | "prompt"
  | "tool"
  | "reply";

export interface SceneLine {
  readonly kind: SceneLineKind;
  readonly text: string;
}

export type SceneStep =
  | { readonly kind: "move"; readonly target: SceneTarget }
  | { readonly kind: "click"; readonly target: SceneTarget }
  | { readonly kind: "print"; readonly lines: readonly SceneLine[] }
  | { readonly kind: "type"; readonly line: SceneLine }
  | { readonly kind: "pause"; readonly ticks: number };

export interface SceneCopy {
  readonly prompt: string;
  readonly connected: string;
  readonly reply: string;
}

export interface VisibleLine {
  readonly id: string;
  readonly kind: SceneLineKind;
  readonly text: string;
  readonly isTyping: boolean;
}

export interface SceneFrame {
  readonly cursor: SceneTarget;
  readonly clickCount: number;
  readonly isClicking: boolean;
  readonly zoom: SceneTarget | null;
  readonly isTabSelected: boolean;
  readonly isCopied: boolean;
  readonly lines: readonly VisibleLine[];
  readonly isDone: boolean;
}

const MOVE_TICKS = 26;
const CLICK_TICKS = 12;
const PRINT_TICKS = 10;
const CHARS_PER_TICK = 1;

const CONFIG_FILES: Readonly<Record<SceneClient, string | null>> = {
  "claude-code": null,
  codex: "~/.codex/config.toml",
  cursor: "~/.cursor/mcp.json",
};

const START_COMMANDS: Readonly<Record<SceneClient, string | null>> = {
  "claude-code": "claude",
  codex: "codex",
  cursor: null,
};

const MCP_TOOLS_USED = ["create_project", "apply_operations", "screenshot"];

function setupLines(client: SceneClient, code: string): readonly SceneLine[] {
  const file = CONFIG_FILES[client];
  if (file === null) return [{ kind: "command", text: code }];
  return [
    { kind: "file", text: file },
    ...code.split("\n").map((text): SceneLine => ({ kind: "code", text })),
  ];
}

function commandSteps(start: string | null): readonly SceneStep[] {
  if (start === null) return [];
  return [{ kind: "type", line: { kind: "command", text: start } }];
}

export function buildScene(
  client: SceneClient,
  code: string,
  copy: SceneCopy,
): readonly SceneStep[] {
  const start = START_COMMANDS[client];
  return [
    { kind: "pause", ticks: 8 },
    { kind: "move", target: "tab" },
    { kind: "click", target: "tab" },
    { kind: "move", target: "copy" },
    { kind: "click", target: "copy" },
    { kind: "move", target: "terminal" },
    { kind: "click", target: "terminal" },
    { kind: "print", lines: setupLines(client, code) },
    { kind: "print", lines: [{ kind: "reply", text: copy.connected }] },
    ...commandSteps(start),
    { kind: "type", line: { kind: "prompt", text: copy.prompt } },
    ...MCP_TOOLS_USED.map(
      (tool): SceneStep => ({
        kind: "print",
        lines: [{ kind: "tool", text: `pixel-kit · ${tool}` }],
      }),
    ),
    { kind: "print", lines: [{ kind: "reply", text: copy.reply }] },
    { kind: "pause", ticks: 20 },
  ];
}

function stepTicks(step: SceneStep): number {
  switch (step.kind) {
    case "move":
      return MOVE_TICKS;
    case "click":
      return CLICK_TICKS;
    case "print":
      return PRINT_TICKS;
    case "type":
      return Math.ceil(step.line.text.length / CHARS_PER_TICK);
    case "pause":
      return step.ticks;
  }
}

export function sceneLength(steps: readonly SceneStep[]): number {
  return steps.reduce((total, step) => total + stepTicks(step), 0);
}

const INITIAL_FRAME: SceneFrame = {
  cursor: "start",
  clickCount: 0,
  isClicking: false,
  zoom: null,
  isTabSelected: false,
  isCopied: false,
  lines: [],
  isDone: false,
};

function applyStep(
  frame: SceneFrame,
  step: SceneStep,
  stepIndex: number,
  elapsed: number,
): SceneFrame {
  const isRunning = elapsed < stepTicks(step);
  switch (step.kind) {
    case "move":
      return { ...frame, cursor: step.target, isClicking: false, zoom: null };
    case "click":
      return {
        ...frame,
        cursor: step.target,
        clickCount: frame.clickCount + 1,
        isClicking: isRunning,
        zoom: step.target,
        isTabSelected: frame.isTabSelected || step.target === "tab",
        isCopied: frame.isCopied || step.target === "copy",
      };
    case "print":
      return {
        ...frame,
        isClicking: false,
        lines: [
          ...frame.lines,
          ...step.lines.map((line, lineIndex) => ({
            ...line,
            id: `${stepIndex}-${lineIndex}`,
            isTyping: false,
          })),
        ],
      };
    case "type":
      return {
        ...frame,
        isClicking: false,
        lines: [
          ...frame.lines,
          {
            id: `${stepIndex}-0`,
            kind: step.line.kind,
            text: step.line.text.slice(0, elapsed * CHARS_PER_TICK),
            isTyping: isRunning,
          },
        ],
      };
    case "pause":
      return { ...frame, isClicking: false };
  }
}

export function sceneFrame(
  steps: readonly SceneStep[],
  tick: number,
): SceneFrame {
  const result = steps.reduce(
    (state, step, stepIndex) => {
      if (state.remaining <= 0) return state;
      const ticks = stepTicks(step);
      const elapsed = Math.min(state.remaining, ticks);
      return {
        frame: applyStep(state.frame, step, stepIndex, elapsed),
        remaining: state.remaining - ticks,
      };
    },
    { frame: INITIAL_FRAME, remaining: tick },
  );
  const isDone = tick >= sceneLength(steps);
  return isDone
    ? { ...result.frame, isDone, isClicking: false, zoom: null }
    : result.frame;
}
