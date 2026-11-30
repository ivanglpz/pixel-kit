import type { PublicOrganizationLink } from "@/config/seo";
import { createContext, useContext } from "react";

export const PublicOrganizationContext =
  createContext<PublicOrganizationLink | null>(null);

export function usePublicOrganization(): PublicOrganizationLink | null {
  return useContext(PublicOrganizationContext);
}
