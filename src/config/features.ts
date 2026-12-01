function readFlag(value: string | undefined): boolean {
  return value === "true" || value === "1";
}

export const FEATURES = {
  designComponents: readFlag(process.env.NEXT_PUBLIC_DESIGN_COMPONENTS),
} as const;
