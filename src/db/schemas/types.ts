import type { StoredOrganizationRole } from "@/utils/organizationPermissions";

export type MODE = "DESIGN_MODE";

export type Role = StoredOrganizationRole;

export type RoleProject = "developer" | "designer" | "viewer" | "commenter";

export type IMembers<role> = {
  user: Omit<
    IUser,
    "password" | "passwordUpdatedAt" | "createdAt" | "updatedAt"
  >;
  role: role;
};

export type IUser = {
  userId: string;
  email: string;
  password: string;
  fullName: string;
  photoUrl: string | null;
  passwordUpdatedAt: string;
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
  createdBy: Omit<
    IUser,
    "password" | "passwordUpdatedAt" | "createdAt" | "updatedAt"
  >;
  rev: number;
  version: number;
  mode: MODE;
  createdAt: string;
  updatedAt: string;
};
export type IProjectWithData = IProject & { data: string };
export type IProjectSaved = Pick<IProject, "_id" | "updatedAt" | "rev">;
