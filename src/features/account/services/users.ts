import type { IUser } from "@/domain/types";
import { isRecord } from "@/editor/document";
import {
  toConnectedAccounts,
  type ConnectedAccount,
} from "@/domain/account-linking";
import { isOAuthProvider, type OAuthProvider } from "@/domain/oauth";
import { isAxiosError } from "axios";
import { api } from "@/services/axios";

const UPLOAD_PHOTO_TIMEOUT_MS = 30_000;
const AUTH_REQUEST_TIMEOUT_MS = 15_000;

export interface UserProfile {
  readonly userId: string;
  readonly email: string;
  readonly fullName: string;
  readonly photoUrl: string | null;
  readonly connectedAccounts: readonly ConnectedAccount[];
  readonly createdAt: string;
}

export type DisconnectOAuthAccountResult =
  | { readonly kind: "removed"; readonly user: UserProfile }
  | { readonly kind: "not-connected" }
  | { readonly kind: "last-provider" };

function toNullableString(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function toUserProfile(user: unknown): UserProfile {
  if (
    !isRecord(user) ||
    typeof user.userId !== "string" ||
    typeof user.email !== "string" ||
    typeof user.fullName !== "string" ||
    !Array.isArray(user.connectedAccounts) ||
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
    connectedAccounts: toConnectedAccounts(user.connectedAccounts),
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

export const fetchOAuthProviders = async (): Promise<OAuthProvider[]> => {
  const response = await api.get<unknown>("/auth/providers", {
    timeout: AUTH_REQUEST_TIMEOUT_MS,
  });
  const providers = isRecord(response.data) ? response.data.providers : null;
  if (!Array.isArray(providers)) {
    throw new Error("The providers response has an unexpected shape");
  }
  return providers.filter(isOAuthProvider);
};

export const startOAuthConnect = async ({
  provider,
  returnPath,
}: {
  readonly provider: OAuthProvider;
  readonly returnPath: string;
}): Promise<string> => {
  const response = await api.post<unknown>(
    `/auth/${provider}/connect`,
    { returnPath },
    { timeout: AUTH_REQUEST_TIMEOUT_MS },
  );
  const url = isRecord(response.data) ? response.data.url : null;
  if (typeof url !== "string" || !url.startsWith("https://")) {
    throw new Error("The connect response has an unexpected shape");
  }
  return url;
};

export const disconnectOAuthAccount = async (
  provider: OAuthProvider,
): Promise<DisconnectOAuthAccountResult> => {
  try {
    const response = await api.delete<unknown>(
      `/users/oauth-accounts/${provider}`,
      { timeout: AUTH_REQUEST_TIMEOUT_MS },
    );
    return { kind: "removed", user: readUser(response.data) };
  } catch (error) {
    const status = isAxiosError(error) ? error.response?.status : null;
    if (status === 404) return { kind: "not-connected" };
    if (status === 409) return { kind: "last-provider" };
    throw error;
  }
};
