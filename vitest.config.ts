import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/editor/core/**/*.test.ts"],
    passWithNoTests: true,
  },
});
