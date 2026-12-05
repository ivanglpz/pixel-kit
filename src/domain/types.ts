export type MODE = "DESIGN_MODE";

export type IUser = {
  readonly userId: string;
  readonly email: string;
  readonly fullName: string;
  readonly photoUrl: string | null;
  readonly createdAt: string;
};

export type IProject = {
  readonly _id: string;
  readonly name: string;
  readonly slug: string | null;
  readonly organizationSlug: string | null;
  readonly isPublic: boolean;
  readonly organization: string;
  readonly previewUrl: string;
  readonly coverPageId: string | null;
  readonly prompt: string;
  readonly createdBy: Omit<IUser, "createdAt">;
  readonly rev: number;
  readonly version: number;
  readonly mode: MODE;
  readonly createdAt: string;
  readonly updatedAt: string;
};

export type IProjectSaved = Pick<IProject, "_id" | "updatedAt" | "rev">;
