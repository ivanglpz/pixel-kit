import type { StoredOrganizationRole } from "@/utils/organizationPermissions";

export type MODE = "DESIGN_MODE";

export type Role = StoredOrganizationRole;

export type RoleProject = "developer" | "designer" | "viewer" | "commenter";

export type IMembers<role> = {
  user: Omit<IUser, "createdAt">;
  role: role;
};

export type IUser = {
  userId: string;
  email: string;
  fullName: string;
  photoUrl: string | null;
  createdAt: string;
};

export type IOrganization = {
  _id: string;
  name: string;
  members: IMembers<Role>[];
};

export type IProject = {
  _id: string;
  name: string;
  isPublic: boolean;
  organization: string;
  previewUrl: string;
  createdBy: Omit<IUser, "createdAt">;
  rev: number;
  version: number;
  mode: MODE;
  createdAt: string;
  updatedAt: string;
};
export type IProjectSaved = Pick<IProject, "_id" | "updatedAt" | "rev">;
