import { describe, expect, it } from "vitest";
import { encodePendingLogin, readAbandonedLogin } from "./pending-login";

const STARTED_AT = 1_000_000;
const TEN_MINUTES_MS = 600_000;

describe("readAbandonedLogin", () => {
  it("returns the provider when the guest comes back to /guest without finishing GitHub sign-in", () => {
    const raw = encodePendingLogin({
      provider: "github",
      startedAt: STARTED_AT,
    });

    expect(readAbandonedLogin(raw, STARTED_AT + 7_000)).toBe("github");
  });

  it("returns null when no sign-in was started from the guest gate", () => {
    expect(readAbandonedLogin(null, STARTED_AT)).toBeNull();
  });

  it("returns null once the sign-in attempt is older than the OAuth state", () => {
    const raw = encodePendingLogin({
      provider: "google",
      startedAt: STARTED_AT,
    });

    expect(readAbandonedLogin(raw, STARTED_AT + TEN_MINUTES_MS + 1)).toBeNull();
  });

  it("returns null for corrupt or unknown values", () => {
    expect(readAbandonedLogin("not json", STARTED_AT)).toBeNull();
    expect(
      readAbandonedLogin(
        JSON.stringify({ provider: "gitlab", startedAt: STARTED_AT }),
        STARTED_AT,
      ),
    ).toBeNull();
  });
});
