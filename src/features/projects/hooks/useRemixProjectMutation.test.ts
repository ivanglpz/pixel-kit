import { describe, expect, it } from "vitest";
import { REMIX_MUTATION_KEY } from "./useRemixProjectMutation";

describe("useRemixProjectMutation", () => {
  it("keeps a stable mutation key", () => {
    expect(REMIX_MUTATION_KEY).toEqual(["remix-project-mutation"]);
  });
});
