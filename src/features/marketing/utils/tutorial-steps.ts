export interface TutorialStep {
  readonly title: string;
  readonly body: string;
}

function isStep(value: unknown): value is TutorialStep {
  return (
    typeof value === "object" &&
    value !== null &&
    "title" in value &&
    "body" in value &&
    typeof value.title === "string" &&
    typeof value.body === "string"
  );
}

export function parseTutorialSteps(raw: unknown): readonly TutorialStep[] {
  if (typeof raw !== "object" || raw === null) return [];
  return Object.values(raw).filter(isStep);
}
