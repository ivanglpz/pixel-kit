export const jwtSecret = (): string => {
  const value = process.env.JWT_SECRET;
  if (!value) throw new Error("Missing environment variable JWT_SECRET");
  return value;
};

export const projectTemplateId = (): string | null => {
  const value = process.env.PROJECT_TEMPLATE;
  return value ? value : null;
};
