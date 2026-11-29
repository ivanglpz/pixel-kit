import { isRecord } from "@/editor/document";
import { isAxiosError } from "axios";
import { api } from "./axios";

const CREATE_ORGANIZATION_TIMEOUT_MS = 15 * 1000;
const BAD_REQUEST_STATUS = 400;

export type OrganizationRole = "owner" | "admin" | "member";

export interface OrganizationSummary {
  readonly _id: string;
  readonly name: string;
  readonly role: OrganizationRole;
}

function toOrganizationRole(role: unknown): OrganizationRole {
  return role === "owner" || role === "admin" ? role : "member";
}

function toOrganizationSummary(value: unknown): OrganizationSummary {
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
    role: toOrganizationRole(value.role),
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
