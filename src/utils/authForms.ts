import { isRecord } from "@/editor/document";
import { en, type Messages } from "@/i18n/messages/en";
import { isAxiosError } from "axios";
import { z } from "zod";
import { ACCOUNT_LIMITS, validateNewPassword } from "./account";

export type AuthErrorKey = keyof Messages["auth"]["errors"];

export const EMAIL_REQUIRED_ERROR = "emailRequired" satisfies AuthErrorKey;
export const EMAIL_INVALID_ERROR = "emailInvalid" satisfies AuthErrorKey;
export const PASSWORD_REQUIRED_ERROR =
  "passwordRequired" satisfies AuthErrorKey;
export const INVALID_CREDENTIALS_ERROR =
  "invalidCredentials" satisfies AuthErrorKey;
export const EMAIL_TAKEN_ERROR = "emailTaken" satisfies AuthErrorKey;
export const NETWORK_ERROR = "network" satisfies AuthErrorKey;
export const GENERIC_AUTH_ERROR = "generic" satisfies AuthErrorKey;
export const FULL_NAME_ERROR = "fullName" satisfies AuthErrorKey;
export const PASSWORD_RULES_ERROR = "passwordRules" satisfies AuthErrorKey;

export const AUTH_ERROR_VALUES = {
  max: ACCOUNT_LIMITS.fullNameMax,
  min: ACCOUNT_LIMITS.passwordMin,
} as const;

export function isAuthErrorKey(value: string): value is AuthErrorKey {
  return Object.hasOwn(en.auth.errors, value);
}

const SERVER_EMAIL_TAKEN = "User already exists";
const HTTP_UNAUTHORIZED = 401;
const HTTP_BAD_REQUEST = 400;

const emailField = z
  .string()
  .trim()
  .min(1, EMAIL_REQUIRED_ERROR)
  .regex(z.regexes.email, EMAIL_INVALID_ERROR);

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, PASSWORD_REQUIRED_ERROR),
});

export const signupSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, FULL_NAME_ERROR)
    .max(ACCOUNT_LIMITS.fullNameMax, FULL_NAME_ERROR),
  email: emailField,
  password: z
    .string()
    .refine(
      (value) => validateNewPassword(value) === null,
      PASSWORD_RULES_ERROR,
    ),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
export type SignupFormValues = z.infer<typeof signupSchema>;

export interface AuthFailure {
  readonly status: number | null;
  readonly message: string | null;
}

export interface AuthFormError {
  readonly field: "email" | null;
  readonly message: AuthErrorKey;
}

export function readAuthFailure(error: unknown): AuthFailure {
  if (!isAxiosError(error)) {
    return { status: null, message: null };
  }
  const body: unknown = error.response?.data;
  const message =
    isRecord(body) && typeof body.error === "string" ? body.error : null;
  return { status: error.response?.status ?? null, message };
}

function toCommonError({ status }: AuthFailure): AuthFormError {
  return {
    field: null,
    message: status === null ? NETWORK_ERROR : GENERIC_AUTH_ERROR,
  };
}

export function toLoginError(failure: AuthFailure): AuthFormError {
  if (failure.status === HTTP_UNAUTHORIZED) {
    return { field: null, message: INVALID_CREDENTIALS_ERROR };
  }
  return toCommonError(failure);
}

export function toSignupError(failure: AuthFailure): AuthFormError {
  if (
    failure.status === HTTP_BAD_REQUEST &&
    failure.message === SERVER_EMAIL_TAKEN
  ) {
    return { field: "email", message: EMAIL_TAKEN_ERROR };
  }
  return toCommonError(failure);
}
