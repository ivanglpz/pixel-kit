import type { IUser } from "@/db/schemas/types";
import { isRecord } from "@/editor/document";
import { isAxiosError } from "axios";
import Cookies from "js-cookie";
import { api } from "./axios";

const UPLOAD_PHOTO_TIMEOUT_MS = 30_000;
const AUTH_REQUEST_TIMEOUT_MS = 15_000;
const WRONG_PASSWORD_MESSAGE = "Current password is incorrect";

export interface UserProfile {
  readonly userId: string;
  readonly email: string;
  readonly fullName: string;
  readonly photoUrl: string | null;
  readonly passwordUpdatedAt: string | null;
  readonly hasPassword: boolean;
  readonly createdAt: string;
}

export class WrongPasswordError extends Error {
  constructor() {
    super(WRONG_PASSWORD_MESSAGE);
  }
}

export const loginUser = ({
  email,
  password,
}: Pick<IUser, "email" | "password">) => {
  return api.post(
    "/users/login",
    { email, password },
    { timeout: AUTH_REQUEST_TIMEOUT_MS },
  );
};
export const createUser = async ({
  fullName,
  email,
  password,
}: Pick<IUser, "fullName" | "email" | "password">) => {
  return api.post(
    "/users/create",
    { fullName, email, password },
    { timeout: AUTH_REQUEST_TIMEOUT_MS },
  );
};

function toNullableString(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function toUserProfile(user: unknown): UserProfile {
  if (
    !isRecord(user) ||
    typeof user.userId !== "string" ||
    typeof user.email !== "string" ||
    typeof user.fullName !== "string" ||
    typeof user.hasPassword !== "boolean" ||
    typeof user.createdAt !== "string"
  ) {
    throw new Error("The account response has an unexpected shape");
  }
  const photoUrl = toNullableString(user.photoUrl);
  return {
    userId: user.userId,
    email: user.email,
    fullName: user.fullName,
    photoUrl: photoUrl === "" ? null : photoUrl,
    passwordUpdatedAt: toNullableString(user.passwordUpdatedAt),
    hasPassword: user.hasPassword,
    createdAt: user.createdAt,
  };
}

function readUser(body: unknown): UserProfile {
  return toUserProfile(isRecord(body) ? body.user : null);
}

export const meUser = async (): Promise<UserProfile> => {
  const response = await api.get<unknown>("/users/me");
  return readUser(response.data);
};

export const updateUserProfile = async ({
  fullName,
}: Pick<IUser, "fullName">): Promise<UserProfile> => {
  const response = await api.put<unknown>("/users/update", { fullName });
  return readUser(response.data);
};

export const uploadUserPhoto = async (file: File): Promise<string> => {
  const formData = new FormData();
  formData.append("image", file);
  const response = await api.post<unknown>("/users/photo", formData, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: UPLOAD_PHOTO_TIMEOUT_MS,
  });
  const url = isRecord(response.data) ? response.data.url : null;
  if (typeof url !== "string") {
    throw new Error("The upload response has an unexpected shape");
  }
  return url;
};

export const removeUserPhoto = async (): Promise<void> => {
  await api.delete("/users/photo");
};

export const changePassword = async ({
  oldPassword,
  newPassword,
}: {
  oldPassword: string;
  newPassword: string;
}): Promise<void> => {
  try {
    const response = await api.put<unknown>("/users/change-password", {
      oldPassword,
      newPassword,
    });
    const token = isRecord(response.data) ? response.data.token : null;
    if (typeof token !== "string") {
      throw new Error("The password response has an unexpected shape");
    }
    Cookies.set("accessToken", token);
  } catch (error) {
    if (
      isAxiosError(error) &&
      error.response?.status === 400 &&
      isRecord(error.response.data) &&
      error.response.data.error === WRONG_PASSWORD_MESSAGE
    ) {
      throw new WrongPasswordError();
    }
    throw error;
  }
};
