import { describe, expect, it } from "vitest";
import {
  CONTACT_EMAIL,
  CONTACT_MAILTO,
  LEGAL_OPERATOR,
  LEGAL_REVIEWED,
} from "./legal";

describe("legal constants", () => {
  it("builds the mailto link from the contact email", () => {
    expect(CONTACT_MAILTO).toBe(`mailto:${CONTACT_EMAIL}`);
  });

  it("only marks the legal texts as reviewed once the operator is filled in", () => {
    if (LEGAL_REVIEWED) {
      expect(LEGAL_OPERATOR).not.toBeNull();
    }
    expect(typeof LEGAL_REVIEWED).toBe("boolean");
  });
});
