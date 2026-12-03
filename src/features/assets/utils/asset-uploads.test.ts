import { describe, expect, it } from "vitest";
import {
  summarizeUploadQueue,
  EMPTY_UPLOAD_QUEUE,
  MAX_PARALLEL_UPLOADS,
  selectUploadsToStart,
  toUploadFailure,
  uploadQueueReducer,
  validateUploadBatch,
  type UploadQueueEvent,
  type UploadQueueState,
} from "./asset-uploads";

const LIMITS = {
  maxFiles: 20,
  acceptedTypes: ["image/png", "image/jpeg", "image/webp", "image/gif"],
};

function file(name: string, type: string): File {
  return new File(["x"], name, { type });
}

function reduce(
  events: readonly UploadQueueEvent[],
  initial: UploadQueueState = EMPTY_UPLOAD_QUEUE,
): UploadQueueState {
  return events.reduce(uploadQueueReducer, initial);
}

function enqueueIds(ids: readonly string[]): UploadQueueEvent {
  return {
    kind: "enqueue",
    uploads: ids.map((id) => ({
      id,
      file: file(`${id}.png`, "image/png"),
      failure: null,
    })),
  };
}

function statusOf(state: UploadQueueState, id: string) {
  return state.items.find((item) => item.id === id)?.status;
}

describe("validateUploadBatch", () => {
  it("accepts PNG, JPEG, WebP and GIF", () => {
    const files = [
      file("a.png", "image/png"),
      file("b.jpg", "image/jpeg"),
      file("c.webp", "image/webp"),
      file("d.gif", "image/gif"),
    ];

    expect(validateUploadBatch(files, LIMITS)).toEqual({
      kind: "accepted",
      files,
      overflow: 0,
      rejected: [],
    });
  });

  it("rejects unsupported types without queueing them for upload", () => {
    const pdf = file("doc.pdf", "application/pdf");
    const svg = file("icon.svg", "image/svg+xml");
    const png = file("a.png", "image/png");

    const result = validateUploadBatch([pdf, png, svg], LIMITS);

    expect(result.files).toEqual([png]);
    expect(result.rejected).toEqual([
      { file: pdf, reason: "unsupported-type" },
      { file: svg, reason: "unsupported-type" },
    ]);
  });

  it("keeps the first maxFiles files and reports the overflow", () => {
    const files = Array.from({ length: 21 }, (_, index) =>
      file(`${index}.png`, "image/png"),
    );

    const result = validateUploadBatch(files, LIMITS);

    expect(result.files).toHaveLength(20);
    expect(result.files).toEqual(files.slice(0, 20));
    expect(result.overflow).toBe(1);
  });
});

describe("uploadQueueReducer", () => {
  it("enqueue leaves new uploads waiting and pre-rejected ones failed", () => {
    const state = reduce([
      enqueueIds(["a"]),
      {
        kind: "enqueue",
        uploads: [
          {
            id: "b",
            file: file("b.pdf", "application/pdf"),
            failure: "unsupported-type",
          },
        ],
      },
    ]);

    expect(statusOf(state, "a")).toEqual({ kind: "waiting" });
    expect(statusOf(state, "b")).toEqual({
      kind: "failed",
      reason: "unsupported-type",
    });
  });

  it("never has more than three uploads in flight", () => {
    const ids = ["a", "b", "c", "d"];
    const state = reduce([
      enqueueIds(ids),
      ...ids.map((id): UploadQueueEvent => ({ kind: "upload", id })),
    ]);

    const inFlight = state.items.filter(
      (item) => item.status.kind === "uploading",
    );
    expect(MAX_PARALLEL_UPLOADS).toBe(3);
    expect(inFlight).toHaveLength(3);
    expect(statusOf(state, "d")).toEqual({ kind: "waiting" });
    expect(selectUploadsToStart(state)).toEqual([]);
  });
});

describe("uploadQueueReducer optimizing and progress", () => {
  it("counts optimizing uploads against the limit", () => {
    const state = reduce([
      enqueueIds(["a", "b", "c", "d"]),
      { kind: "optimize", id: "a" },
      { kind: "upload", id: "b" },
      { kind: "upload", id: "c" },
      { kind: "optimize", id: "d" },
    ]);

    expect(statusOf(state, "d")).toEqual({ kind: "waiting" });
    expect(
      statusOf(uploadQueueReducer(state, { kind: "upload", id: "a" }), "a"),
    ).toEqual({ kind: "uploading", progress: 0 });
  });

  it("selects waiting uploads in order up to the free slots", () => {
    const state = reduce([
      enqueueIds(["a", "b", "c", "d", "e"]),
      { kind: "upload", id: "a" },
    ]);

    expect(selectUploadsToStart(state)).toEqual(["b", "c"]);
  });

  it("does not move progress backwards", () => {
    const state = reduce([
      enqueueIds(["a"]),
      { kind: "upload", id: "a" },
      { kind: "progress", id: "a", progress: 60 },
      { kind: "progress", id: "a", progress: 40 },
    ]);

    expect(statusOf(state, "a")).toEqual({ kind: "uploading", progress: 60 });
  });
});

describe("uploadQueueReducer completion", () => {
  it("removes the row when the upload succeeds", () => {
    const state = reduce([
      enqueueIds(["a", "b"]),
      { kind: "upload", id: "a" },
      { kind: "succeeded", id: "a" },
    ]);

    expect(state.items.map((item) => item.id)).toEqual(["b"]);
  });
});

describe("uploadQueueReducer batch summary", () => {
  it("titles the queue with the position in the batch and resets it when the batch ends", () => {
    const started = reduce([
      enqueueIds(["a", "b", "c"]),
      { kind: "upload", id: "a" },
    ]);
    expect(summarizeUploadQueue(started)).toEqual({
      kind: "uploading",
      current: 1,
      total: 3,
    });

    const second = reduce([{ kind: "succeeded", id: "a" }], started);
    expect(summarizeUploadQueue(second)).toEqual({
      kind: "uploading",
      current: 2,
      total: 3,
    });

    const failedLast = reduce(
      [
        { kind: "succeeded", id: "b" },
        { kind: "upload", id: "c" },
        { kind: "failed", id: "c", reason: "server" },
      ],
      second,
    );
    expect(failedLast.completed).toBe(0);
    expect(summarizeUploadQueue(failedLast)).toEqual({
      kind: "failed",
      count: 1,
    });
    expect(
      summarizeUploadQueue(reduce([{ kind: "retry", id: "c" }], failedLast)),
    ).toEqual({ kind: "uploading", current: 1, total: 1 });
  });
});

describe("uploadQueueReducer batch totals", () => {
  it("counts a failed upload in the batch total while the rest keep uploading", () => {
    const state = reduce([
      enqueueIds(["a", "b", "c"]),
      { kind: "upload", id: "a" },
      { kind: "succeeded", id: "a" },
      { kind: "upload", id: "b" },
      { kind: "failed", id: "b", reason: "server" },
      { kind: "upload", id: "c" },
    ]);
    expect(summarizeUploadQueue(state)).toEqual({
      kind: "uploading",
      current: 2,
      total: 3,
    });
  });
});

describe("uploadQueueReducer failures and retries", () => {
  it("keeps the reason when the upload fails", () => {
    const state = reduce([
      enqueueIds(["a"]),
      { kind: "upload", id: "a" },
      { kind: "failed", id: "a", reason: "too-large" },
    ]);

    expect(statusOf(state, "a")).toEqual({
      kind: "failed",
      reason: "too-large",
    });
  });

  it("retry moves a failed upload back to waiting", () => {
    const state = reduce([
      enqueueIds(["a"]),
      { kind: "upload", id: "a" },
      { kind: "failed", id: "a", reason: "server" },
      { kind: "retry", id: "a" },
    ]);

    expect(statusOf(state, "a")).toEqual({ kind: "waiting" });
  });
});

describe("uploadQueueReducer dismissed rows", () => {
  it("ignores late events for a dismissed row", () => {
    const dismissed = reduce([
      enqueueIds(["a", "b"]),
      { kind: "upload", id: "a" },
      { kind: "failed", id: "a", reason: "server" },
      { kind: "dismiss", id: "a" },
    ]);

    const lateEvents: readonly UploadQueueEvent[] = [
      { kind: "progress", id: "a", progress: 90 },
      { kind: "succeeded", id: "a" },
      { kind: "failed", id: "a", reason: "server" },
      { kind: "upload", id: "a" },
      { kind: "retry", id: "a" },
    ];

    lateEvents.forEach((event) => {
      expect(uploadQueueReducer(dismissed, event)).toBe(dismissed);
    });
  });

  it("does not mutate the previous state", () => {
    const before = reduce([enqueueIds(["a"])]);
    const snapshot = before.items.map((item) => item.status);

    uploadQueueReducer(before, { kind: "upload", id: "a" });

    expect(before.items.map((item) => item.status)).toEqual(snapshot);
  });
});

describe("toUploadFailure", () => {
  it("keeps the reasons the queue shows and folds the rest into server", () => {
    expect(toUploadFailure("unsupported-type")).toBe("unsupported-type");
    expect(toUploadFailure("too-large")).toBe("too-large");
    expect(toUploadFailure("forbidden")).toBe("forbidden");
    expect(toUploadFailure("network")).toBe("server");
    expect(toUploadFailure("timeout")).toBe("server");
    expect(toUploadFailure("provider-failed")).toBe("server");
  });
});
