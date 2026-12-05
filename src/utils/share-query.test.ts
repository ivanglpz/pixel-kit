import { describe, expect, it } from "vitest";
import { readShareQuery } from "./share-query";

describe("readShareQuery", () => {
  it("drops the route params and keeps the rest of the query", () => {
    expect(
      readShareQuery({ slug: "drafs", id: "1", page: "2", tag: ["a", "b"] }, [
        "slug",
        "id",
      ]),
    ).toEqual({ page: "2", tag: ["a", "b"] });
  });
});
