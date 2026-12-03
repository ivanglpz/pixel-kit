import { v4 as createId } from "uuid";
import { getCurrentPage } from "../core/document";
import type { InputController } from "../core/interaction/controller";
import { buildPastedSvg, buildPastedText } from "../core/interaction/external";
import { isClipboardToken } from "../core/interaction/clipboard";
import type { KeyInput } from "../core/interaction/shortcuts";
import type { EditorCore } from "../core/session";
import type { Point } from "../core/types";
import { screenToWorld } from "../core/viewport";
import { parsePastedSvg } from "./paste";

interface ComponentShortcuts {
  readonly createComponent: () => void;
  readonly detachInstance: () => void;
}

interface KeyboardOptions {
  readonly isReadOnly: boolean;
  readonly components: ComponentShortcuts | null;
  readonly uploadImages: ((files: readonly File[], at: Point) => void) | null;
}

const IGNORED_ANCESTORS =
  '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"], [aria-modal="true"]';

function isIgnoredTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement ||
    target.closest(IGNORED_ANCESTORS) !== null
  );
}

function toKeyInput(event: KeyboardEvent): KeyInput {
  return {
    key: event.key,
    code: event.code,
    shiftKey: event.shiftKey,
    altKey: event.altKey,
    isModifier: event.metaKey || event.ctrlKey,
  };
}

function hasTextSelection(): boolean {
  const selection = document.getSelection();
  return selection !== null && selection.toString() !== "";
}

function viewSizeOf(container: HTMLElement) {
  return { width: container.clientWidth, height: container.clientHeight };
}

function viewCenterOf(container: HTMLElement, core: EditorCore): Point {
  const page = getCurrentPage(core.getSnapshot().doc);
  const size = viewSizeOf(container);
  if (page === null) return { x: 0, y: 0 };
  return screenToWorld(page.viewport, {
    x: size.width / 2,
    y: size.height / 2,
  });
}

function runComponentShortcut(
  event: KeyboardEvent,
  options: KeyboardOptions,
): boolean {
  const { components } = options;
  const isCombo =
    (event.metaKey || event.ctrlKey) && event.altKey && !event.shiftKey;
  if (components === null || options.isReadOnly || !isCombo) return false;
  if (event.code === "KeyK") {
    components.createComponent();
    return true;
  }
  if (event.code === "KeyB") {
    components.detachInstance();
    return true;
  }
  return false;
}

function createKeyDownHandler(
  container: HTMLElement,
  controller: InputController,
  options: KeyboardOptions,
): (event: KeyboardEvent) => void {
  return (event) => {
    if (isIgnoredTarget(event.target) || event.isComposing) return;
    if (runComponentShortcut(event, options)) {
      event.preventDefault();
      return;
    }
    controller.setModifiers(event.shiftKey, event.altKey);
    if (controller.keyDown(toKeyInput(event), viewSizeOf(container))) {
      event.preventDefault();
    }
  };
}

function createKeyUpHandler(
  controller: InputController,
): (event: KeyboardEvent) => void {
  return (event) => {
    if (isIgnoredTarget(event.target) || event.isComposing) return;
    controller.setModifiers(event.shiftKey, event.altKey);
  };
}

function writeClipboard(event: ClipboardEvent, token: string | null) {
  if (token === null || event.clipboardData === null) return;
  event.clipboardData.setData("text/plain", token);
  event.preventDefault();
}

function createCopyHandler(
  readToken: () => string | null,
): (event: ClipboardEvent) => void {
  return (event) => {
    if (isIgnoredTarget(event.target) || hasTextSelection()) return;
    writeClipboard(event, readToken());
  };
}

function insertText(controller: InputController, text: string, at: Point) {
  const id = createId();
  const svg = parsePastedSvg(text);
  controller.insertNodes([
    svg === null
      ? buildPastedText(id, text, at)
      : buildPastedSvg(id, { ...svg, name: `svg ${id.slice(0, 2)}` }, at),
  ]);
}

function createPasteHandler(
  container: HTMLElement,
  core: EditorCore,
  controller: InputController,
  options: KeyboardOptions,
): (event: ClipboardEvent) => void {
  return (event) => {
    const { clipboardData } = event;
    if (isIgnoredTarget(event.target) || clipboardData === null) return;
    const files = [...clipboardData.files];
    if (files.length > 0) {
      event.preventDefault();
      options.uploadImages?.(files, viewCenterOf(container, core));
      return;
    }
    const text = clipboardData.getData("text").trim();
    if (text === "") return;
    if (isClipboardToken(text)) {
      event.preventDefault();
      controller.paste(text);
      return;
    }
    if (core.getSnapshot().selectedIds.length > 0) return;
    event.preventDefault();
    insertText(controller, text, viewCenterOf(container, core));
  };
}

export function attachKeyboardInput(
  container: HTMLElement,
  core: EditorCore,
  controller: InputController,
  options: KeyboardOptions,
): () => void {
  const handleKeyDown = createKeyDownHandler(container, controller, options);
  const handleKeyUp = createKeyUpHandler(controller);
  const handleCopy = createCopyHandler(() => controller.copy());
  const handleCut = createCopyHandler(() => controller.cut());
  const handlePaste = createPasteHandler(container, core, controller, options);

  document.addEventListener("keydown", handleKeyDown);
  document.addEventListener("keyup", handleKeyUp);
  if (!options.isReadOnly) {
    document.addEventListener("copy", handleCopy);
    document.addEventListener("cut", handleCut);
    document.addEventListener("paste", handlePaste);
  }

  return () => {
    document.removeEventListener("keydown", handleKeyDown);
    document.removeEventListener("keyup", handleKeyUp);
    document.removeEventListener("copy", handleCopy);
    document.removeEventListener("cut", handleCut);
    document.removeEventListener("paste", handlePaste);
  };
}
