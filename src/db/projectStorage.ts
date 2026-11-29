import type { ProjectStorage } from "./schemas/projects";

export function readProjectStorage(): ProjectStorage {
  return process.env.PROJECT_STORAGE === "nodes" ? "nodes" : "legacy";
}
