import { PROJECT_PROMPT_MAX_LENGTH } from "@/domain/project-prompt";

export const GALLERY_PROMPT_KEY = "pixel-kit:gallery-prompt";

interface PromptStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function saveGalleryPrompt(
  storage: PromptStorage | null,
  prompt: string,
): void {
  if (storage === null) return;
  const text = prompt.trim().slice(0, PROJECT_PROMPT_MAX_LENGTH);
  try {
    if (text === "") storage.removeItem(GALLERY_PROMPT_KEY);
    else storage.setItem(GALLERY_PROMPT_KEY, text);
  } catch {
    return;
  }
}

export function readGalleryPrompt(
  storage: PromptStorage | null,
): string | null {
  if (storage === null) return null;
  try {
    const stored = storage.getItem(GALLERY_PROMPT_KEY);
    return stored === null || stored.trim() === "" ? null : stored;
  } catch {
    return null;
  }
}

export function clearGalleryPrompt(storage: PromptStorage | null): void {
  if (storage === null) return;
  try {
    storage.removeItem(GALLERY_PROMPT_KEY);
  } catch {
    return;
  }
}

export function browserPromptStorage(): PromptStorage | null {
  return typeof window === "undefined" ? null : window.sessionStorage;
}
