import { describe, expect, it } from "vitest";
import { remixDestination } from "./useRemixProject";

describe("remixDestination", () => {
  it("opens the copy in the editor when the goal is to edit", () => {
    expect(remixDestination("edit", "507f1f77bcf86cd799439011")).toBe(
      "/app/project/507f1f77bcf86cd799439011",
    );
  });

  it("sends the copy to the connect step when the goal is to connect", () => {
    expect(remixDestination("connect", "507f1f77bcf86cd799439011")).toBe(
      "/app/connect?project=507f1f77bcf86cd799439011",
    );
  });
});
