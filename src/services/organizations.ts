import { isRecord } from "@/editor/document";
import { normalizeRole } from "@/utils/organizationPermissions";
import type { OrganizationSummary } from "@/utils/organizations";
import type {
  OrganizationVisibility,
  VisibilityRejection,
} from "@/utils/organizationVisibility";
import { isAxiosError } from "axios";
import { api } from "./axios";

const CREATE_ORGANIZATION_TIMEOUT_MS = 15 * 1000;
const BAD_REQUEST_STATUS = 400;

export function toOrganizationSummary(value: unknown): OrganizationSummary {
  if (
    !isRecord(value) ||
    typeof value._id !== "string" ||
    typeof value.name !== "string"
  ) {
    throw new Error("The organizations response has an unexpected shape");
  }
  return {
    _id: value._id,
    name: value.name,
    role: normalizeRole(value.role),
  };
}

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
  constructor() {
    super("The server rejected the organization name");
    this.name = "OrganizationNameRejectedError";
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

const VISIBILITY_READ_TIMEOUT_MS = 30_000;
const VISIBILITY_WRITE_TIMEOUT_MS = 15 * 1000;

export type VisibilityErrorReason = VisibilityRejection | "slug-taken" | null;

export class VisibilityUpdateError extends Error {
  readonly reason: VisibilityErrorReason;

  constructor(reason: VisibilityErrorReason) {
    super("The server rejected the organization visibility");
    this.name = "VisibilityUpdateError";
    this.reason = reason;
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
  "invalid-visibility",
  "description-too-long",
  "invalid-website",
  "slug-taken",
];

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
    typeof data.description !== "string" ||
    typeof data.websiteUrl !== "string"
  ) {
    throw new Error("The visibility response has an unexpected shape");
  }
  return {
    isPublic: data.isPublic,
    slug: data.slug,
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
  readonly slug: string | null;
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
      );
    }
    throw error;
  }
};
