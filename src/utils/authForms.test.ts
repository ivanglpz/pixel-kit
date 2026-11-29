import { AxiosError, AxiosHeaders } from "axios";
import { describe, expect, it } from "vitest";
import { FULL_NAME_ERROR, PASSWORD_RULES_ERROR } from "@/utils/account";
import {
  EMAIL_INVALID_ERROR,
  EMAIL_REQUIRED_ERROR,
  EMAIL_TAKEN_ERROR,
  GENERIC_AUTH_ERROR,
  INVALID_CREDENTIALS_ERROR,
  NETWORK_ERROR,
  PASSWORD_REQUIRED_ERROR,
  loginSchema,
  readAuthFailure,
  signupSchema,
  toLoginError,
  toSignupError,
} from "@/utils/authForms";

function firstIssue(result: {
  success: boolean;
  error?: {
    issues: readonly { path: readonly PropertyKey[]; message: string }[];
  };
}) {
  const issue = result.error?.issues[0];
  return issue === undefined
    ? null
    : { path: issue.path.join("."), message: issue.message };
}

function axiosFailure(status: number | null, data: unknown) {
  const config = { headers: new AxiosHeaders() };
  const response =
    status === null
      ? undefined
      : { status, statusText: "", data, headers: {}, config };
  return new AxiosError("failed", "ERR", config, null, response);
}

describe("loginSchema", () => {
  it("accepts a valid login and trims the email", () => {
    const result = loginSchema.safeParse({
      email: "  ana@pixel.kit  ",
      password: "x",
    });
    expect(result.success).toBe(true);
    expect(result.data?.email).toBe("ana@pixel.kit");
  });

  it.each([
    ["", EMAIL_REQUIRED_ERROR],
    ["   ", EMAIL_REQUIRED_ERROR],
    ["ana@", EMAIL_INVALID_ERROR],
    ["ana.pixel.kit", EMAIL_INVALID_ERROR],
  ])("rejects the email %j", (email, message) => {
    const result = loginSchema.safeParse({ email, password: "x" });
    expect(firstIssue(result)).toEqual({ path: "email", message });
  });

  it("requires a password without checking its strength", () => {
    expect(
      firstIssue(loginSchema.safeParse({ email: "a@b.co", password: "" })),
    ).toEqual({ path: "password", message: PASSWORD_REQUIRED_ERROR });
  });
});

describe("signupSchema", () => {
  const valid = {
    fullName: "Ana Ruiz",
    email: "ana@pixel.kit",
    password: "pixels123",
  };

  it("accepts a valid account", () => {
    expect(signupSchema.safeParse(valid).success).toBe(true);
  });

  it.each(["", "   ", "a".repeat(61)])("rejects the name %j", (fullName) => {
    expect(firstIssue(signupSchema.safeParse({ ...valid, fullName }))).toEqual({
      path: "fullName",
      message: FULL_NAME_ERROR,
    });
  });

  it.each(["short1", "onlyletters", "12345678"])(
    "rejects the weak password %j",
    (password) => {
      expect(
        firstIssue(signupSchema.safeParse({ ...valid, password })),
      ).toEqual({ path: "password", message: PASSWORD_RULES_ERROR });
    },
  );
});

describe("readAuthFailure", () => {
  it("reads the status and the server message", () => {
    expect(
      readAuthFailure(axiosFailure(401, { error: "Invalid credentials" })),
    ).toEqual({ status: 401, message: "Invalid credentials" });
  });

  it("returns no status when the request never got a response", () => {
    expect(readAuthFailure(axiosFailure(null, null))).toEqual({
      status: null,
      message: null,
    });
  });

  it("treats a timed out request as a network failure", () => {
    const failure = readAuthFailure(
      new AxiosError("timeout", AxiosError.ECONNABORTED, {
        headers: new AxiosHeaders(),
      }),
    );
    expect(toLoginError(failure).message).toBe(NETWORK_ERROR);
    expect(toSignupError(failure).message).toBe(NETWORK_ERROR);
  });

  it("ignores errors that are not from axios", () => {
    expect(readAuthFailure(new Error("boom"))).toEqual({
      status: null,
      message: null,
    });
  });
});

describe("toLoginError", () => {
  it("explains wrong credentials at form level", () => {
    expect(
      toLoginError({ status: 401, message: "Invalid credentials" }),
    ).toEqual({ field: null, message: INVALID_CREDENTIALS_ERROR });
  });

  it("tells a network failure apart from a server failure", () => {
    expect(toLoginError({ status: null, message: null }).message).toBe(
      NETWORK_ERROR,
    );
    expect(toLoginError({ status: 500, message: "x" }).message).toBe(
      GENERIC_AUTH_ERROR,
    );
  });
});

describe("toSignupError", () => {
  it("puts a taken email on the email field", () => {
    expect(
      toSignupError({ status: 400, message: "User already exists" }),
    ).toEqual({ field: "email", message: EMAIL_TAKEN_ERROR });
  });

  it("keeps other bad requests at form level", () => {
    expect(
      toSignupError({
        status: 400,
        message: "Email, fullName and password are required",
      }),
    ).toEqual({ field: null, message: GENERIC_AUTH_ERROR });
  });
});
