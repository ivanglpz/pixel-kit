import { describe, expect, it } from "vitest";
import { buildScene, sceneFrame, sceneLength } from "./mcp-scene";

const COPY = {
  prompt: "Create a project with a button",
  connected: "connected",
  reply: "Done",
};

const CLAUDE_COMMAND = "claude mcp add pixel-kit https://example.com/api/mcp";
const CODEX_CONFIG = '[mcp_servers.pixel-kit]\nurl = "https://example.com"';

describe("sceneFrame", () => {
  const steps = buildScene("claude-code", CLAUDE_COMMAND, COPY);
  const total = sceneLength(steps);

  it("starts with an empty terminal", () => {
    expect(sceneFrame(steps, 0)).toMatchObject({ lines: [], isDone: false });
  });

  it("types the prompt one character at a time", () => {
    const typing = Array.from({ length: total }, (_, tick) =>
      sceneFrame(steps, tick),
    ).find((frame) =>
      frame.lines.some((line) => line.kind === "prompt" && line.isTyping),
    );
    const prompt = typing?.lines.find((line) => line.kind === "prompt");
    expect(prompt?.text.length).toBeGreaterThan(0);
    expect(prompt?.text.length).toBeLessThan(COPY.prompt.length);
    expect(COPY.prompt.startsWith(prompt?.text ?? "x")).toBe(true);
  });

  it("ends with every line shown in order", () => {
    const frame = sceneFrame(steps, total);
    expect(frame.isDone).toBe(true);
    expect(frame.lines.map((line) => line.text)).toEqual([
      CLAUDE_COMMAND,
      "connected",
      "claude",
      COPY.prompt,
      "pixel-kit · create_project",
      "pixel-kit · apply_operations",
      "pixel-kit · screenshot",
      "Done",
    ]);
    expect(frame.lines.every((line) => !line.isTyping)).toBe(true);
  });
});

describe("buildScene", () => {
  it("shows the config file before its lines for clients set up by file", () => {
    const steps = buildScene("codex", CODEX_CONFIG, COPY);
    const lines = sceneFrame(steps, sceneLength(steps)).lines;
    expect(lines.slice(0, 3).map((line) => [line.kind, line.text])).toEqual([
      ["file", "~/.codex/config.toml"],
      ["code", "[mcp_servers.pixel-kit]"],
      ["code", 'url = "https://example.com"'],
    ]);
    expect(lines.some((line) => line.text === "codex")).toBe(true);
  });

  it("skips the start command for Cursor and goes to the prompt", () => {
    const steps = buildScene("cursor", "{}", COPY);
    const lines = sceneFrame(steps, sceneLength(steps)).lines;
    expect(lines.some((line) => line.kind === "command")).toBe(false);
    expect(lines.some((line) => line.kind === "prompt")).toBe(true);
  });
});
