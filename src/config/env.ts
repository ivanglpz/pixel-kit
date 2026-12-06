export const jwtSecret = (): string => {
  const value = process.env.JWT_SECRET;
  if (!value) throw new Error("Missing environment variable JWT_SECRET");
  return value;
};

export const projectTemplateId = (): string | null => {
  const value = process.env.PROJECT_TEMPLATE;
  return value ? value : null;
};

export const googleVerification = (): string | undefined =>
  process.env.NEXT_PUBLIC_GOOGLE_VERIFICATION;

export const isProduction = (): boolean =>
  process.env.NODE_ENV === "production";

export const testMongoUri = (): string | undefined =>
  process.env.TEST_MONGO_URI?.trim();

export const openAiAppsChallenge = (): string | null => {
  const value = process.env.OPENAI_APPS_CHALLENGE?.trim();
  return value ? value : null;
};

export const embedFrameAncestors = (): readonly string[] => {
  const raw = process.env.EMBED_FRAME_ANCESTORS;
  return raw === undefined
    ? []
    : raw
        .split(",")
        .map((origin) => origin.trim())
        .filter((origin) => origin !== "");
};
