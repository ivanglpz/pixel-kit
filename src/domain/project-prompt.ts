export const PROJECT_PROMPT_MAX_LENGTH = 2000;

export function readProjectPrompt(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function isProjectPromptTooLong(prompt: string): boolean {
  return prompt.length > PROJECT_PROMPT_MAX_LENGTH;
}

export function isProjectPromptRejected(
  body: Readonly<Record<string, unknown>>,
): boolean {
  return (
    Object.hasOwn(body, "prompt") &&
    isProjectPromptTooLong(readProjectPrompt(body.prompt))
  );
}

export function readProjectPromptPatch(
  body: Readonly<Record<string, unknown>>,
): string | null {
  if (!Object.hasOwn(body, "prompt")) return null;
  const prompt = readProjectPrompt(body.prompt);
  return isProjectPromptTooLong(prompt) ? null : prompt;
}
