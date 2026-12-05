import { describe, expect, it } from "vitest";
import { mongoRepositories } from "./database";

describe("mongoRepositories", () => {
  it("exposes the agent audit repository", () => {
    const repositories = mongoRepositories(null);

    expect(typeof repositories.agentAudit.insert).toBe("function");
    expect(typeof repositories.agentAudit.listByUser).toBe("function");
    expect(typeof repositories.agentEdits.saveLatest).toBe("function");
  });
});
