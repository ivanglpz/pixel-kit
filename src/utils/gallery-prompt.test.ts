import { describe, expect, it } from "vitest";
import { PROJECT_PROMPT_MAX_LENGTH } from "@/domain/project-prompt";
import {
  GALLERY_PROMPT_KEY,
  clearGalleryPrompt,
  readGalleryPrompt,
  saveGalleryPrompt,
} from "./gallery-prompt";

function memoryStorage() {
  const values = new Map<string, string>();
  return {
    values,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
    removeItem: (key: string) => void values.delete(key),
  };
}

describe("gallery prompt handoff", () => {
  it("hands the prompt to the connect step until it is cleared", () => {
    const storage = memoryStorage();
    saveGalleryPrompt(storage, "  A pricing page  ");
    expect(readGalleryPrompt(storage)).toBe("A pricing page");
    expect(readGalleryPrompt(storage)).toBe("A pricing page");
    clearGalleryPrompt(storage);
    expect(readGalleryPrompt(storage)).toBeNull();
  });

  it("keeps nothing for an empty prompt", () => {
    const storage = memoryStorage();
    saveGalleryPrompt(storage, "old");
    saveGalleryPrompt(storage, "   ");
    expect(storage.values.has(GALLERY_PROMPT_KEY)).toBe(false);
    expect(readGalleryPrompt(storage)).toBeNull();
  });

  it("cuts a prompt over the limit", () => {
    const storage = memoryStorage();
    saveGalleryPrompt(storage, "a".repeat(PROJECT_PROMPT_MAX_LENGTH + 50));
    expect(readGalleryPrompt(storage)).toHaveLength(PROJECT_PROMPT_MAX_LENGTH);
  });

  it("does nothing without storage or when storage throws", () => {
    expect(() => saveGalleryPrompt(null, "x")).not.toThrow();
    expect(readGalleryPrompt(null)).toBeNull();
    const broken = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
      removeItem: () => {
        throw new Error("blocked");
      },
    };
    expect(() => saveGalleryPrompt(broken, "x")).not.toThrow();
    expect(() => clearGalleryPrompt(broken)).not.toThrow();
    expect(readGalleryPrompt(broken)).toBeNull();
  });
});
