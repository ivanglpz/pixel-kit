import { describe, expect, it, vi } from "vitest";
import { createStore, nodeTopic } from "./store";

describe("createStore", () => {
  it("notifies only the subscribers of the changed topics, once", () => {
    const store = createStore(0);
    const marks = vi.fn();
    const doc = vi.fn();
    store.subscribe("marks", marks);
    store.subscribe("doc", doc);

    store.setState(1, ["marks", "marks"]);

    expect(store.getState()).toBe(1);
    expect(marks).toHaveBeenCalledTimes(1);
    expect(doc).not.toHaveBeenCalled();
  });

  it("stops notifying after unsubscribe", () => {
    const store = createStore(0);
    const listener = vi.fn();
    const unsubscribe = store.subscribe("marks", listener);

    unsubscribe();
    store.setState(1, ["marks"]);

    expect(listener).not.toHaveBeenCalled();
  });
});

describe("nodeTopic", () => {
  it("scopes a node to its own topic", () => {
    expect(nodeTopic("card")).toBe("node:card");
  });
});
