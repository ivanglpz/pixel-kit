export const jwtSecret = (): string => {
  const value = process.env.JWT_SECRET;
  if (!value) throw new Error("Missing environment variable JWT_SECRET");
  return value;
};
