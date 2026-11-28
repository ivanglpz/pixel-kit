import { isRecord } from "@/editor/core/schema";
import { api } from "./axios";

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
