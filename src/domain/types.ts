export type MODE = "DESIGN_MODE";

export type IUser = {
  userId: string;
  email: string;
  fullName: string;
  photoUrl: string | null;
  createdAt: string;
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
