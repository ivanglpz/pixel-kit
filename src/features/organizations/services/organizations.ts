import { isRecord } from "@/editor/document";
import type { OrganizationSummary } from "@/domain/organizations";
import type {
  OrganizationVisibility,
  VisibilityRejection,
} from "@/domain/organization-visibility";
import { isAxiosError } from "axios";
import { api } from "@/services/axios";
import { toOrganizationSummary } from "../utils/organization-summary";

const CREATE_ORGANIZATION_TIMEOUT_MS = 15 * 1000;
const BAD_REQUEST_STATUS = 400;

export const fetchListOrgs = async (): Promise<
  readonly OrganizationSummary[]
> => {
  const response = await api.get<unknown>("/organizations/byList");
  const data = isRecord(response.data) ? response.data.data : null;
  if (!Array.isArray(data)) {
    throw new Error("The organizations response has an unexpected shape");
  }
  return data.map(toOrganizationSummary);
};

export class OrganizationNameRejectedError extends Error {
  override readonly name = "OrganizationNameRejectedError";

  constructor() {
    super("The server rejected the organization name");
  }
}

export const createOrganization = async (
  name: string,
): Promise<OrganizationSummary> => {
  try {
    const response = await api.post<unknown>(
      "/organizations/create",
      { name },
      { timeout: CREATE_ORGANIZATION_TIMEOUT_MS },
    );
    return toOrganizationSummary(response.data);
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === BAD_REQUEST_STATUS) {
      throw new OrganizationNameRejectedError();
    }
    throw error;
  }
};

export const renameOrganization = async (input: {
  readonly organizationId: string;
  readonly name: string;
}): Promise<OrganizationSummary> => {
  try {
    const response = await api.put<unknown>("/organizations/update", input, {
      timeout: CREATE_ORGANIZATION_TIMEOUT_MS,
    });
    const data = isRecord(response.data) ? response.data.data : null;
    return toOrganizationSummary(data);
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === BAD_REQUEST_STATUS) {
      throw new OrganizationNameRejectedError();
    }
    throw error;
  }
};

const VISIBILITY_READ_TIMEOUT_MS = 30_000;
const VISIBILITY_WRITE_TIMEOUT_MS = 15 * 1000;

export type VisibilityErrorReason =
  | VisibilityRejection
  | "slug-taken"
  | "slug-cooldown"
  | null;

export class VisibilityUpdateError extends Error {
  override readonly name = "VisibilityUpdateError";

  constructor(
    readonly reason: VisibilityErrorReason,
    readonly availableAt: string | null,
  ) {
    super("The server rejected the organization visibility");
  }
}

const VISIBILITY_ERROR_REASONS: readonly Exclude<
  VisibilityErrorReason,
  null
>[] = [
  "too-short",
  "too-long",
  "invalid-characters",
  "slug-required",
  "reserved",
  "slug-cooldown",
  "invalid-visibility",
  "description-too-long",
  "invalid-website",
  "slug-taken",
];

function readAvailableAt(body: unknown): string | null {
  return isRecord(body) && typeof body.availableAt === "string"
    ? body.availableAt
    : null;
}

function readVisibilityErrorReason(body: unknown): VisibilityErrorReason {
  if (!isRecord(body)) return null;
  const match = VISIBILITY_ERROR_REASONS.find(
    (reason) => reason === body.reason,
  );
  return match === undefined ? null : match;
}

export function toOrganizationVisibility(
  value: unknown,
): OrganizationVisibility {
  const data = isRecord(value) ? value.data : null;
  if (
    !isRecord(data) ||
    typeof data.isPublic !== "boolean" ||
    (data.slug !== null && typeof data.slug !== "string") ||
    (data.slugChangeAvailableAt !== null &&
      typeof data.slugChangeAvailableAt !== "string") ||
    typeof data.description !== "string" ||
    typeof data.websiteUrl !== "string"
  ) {
    throw new Error("The visibility response has an unexpected shape");
  }
  return {
    isPublic: data.isPublic,
    slug: data.slug,
    slugChangeAvailableAt: data.slugChangeAvailableAt,
    description: data.description,
    websiteUrl: data.websiteUrl,
  };
}

export const fetchOrganizationVisibility = async (
  organizationId: string,
  signal: AbortSignal,
): Promise<OrganizationVisibility> => {
  const response = await api.get<unknown>("/organizations/visibility", {
    params: { organizationId },
    signal,
    timeout: VISIBILITY_READ_TIMEOUT_MS,
  });
  return toOrganizationVisibility(response.data);
};

export interface UpdateOrganizationVisibilityInput {
  readonly organizationId: string;
  readonly isPublic: boolean;
  readonly slug: string;
  readonly description: string;
  readonly websiteUrl: string;
}

export const updateOrganizationVisibility = async (
  input: UpdateOrganizationVisibilityInput,
): Promise<OrganizationVisibility> => {
  try {
    const response = await api.put<unknown>(
      "/organizations/visibility",
      input,
      {
        timeout: VISIBILITY_WRITE_TIMEOUT_MS,
      },
    );
    return toOrganizationVisibility(response.data);
  } catch (error) {
    if (isAxiosError(error) && error.response !== undefined) {
      throw new VisibilityUpdateError(
        readVisibilityErrorReason(error.response.data),
        readAvailableAt(error.response.data),
      );
    }
    throw error;
  }
};
