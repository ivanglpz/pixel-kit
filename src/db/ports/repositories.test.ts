import { describe, expectTypeOf, it } from "vitest";
import type { Database, Repositories } from "./repositories";

describe("repositories", () => {
  it("expose the agent audit repository, also inside a transaction", () => {
    expectTypeOf<Database>().toHaveProperty("agentAudit");
    expectTypeOf<Database>().toHaveProperty("agentEdits");
    expectTypeOf<Repositories>().toHaveProperty("agentAudit");
  });
});
