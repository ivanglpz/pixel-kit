import type { TutorialSlug } from "@/config/tutorials";
import type { LucideIcon } from "lucide-react";
import {
  Bot,
  Building2,
  FolderPlus,
  Rocket,
  Server,
  Share2,
} from "lucide-react";

export const TUTORIAL_ICONS: Readonly<Record<TutorialSlug, LucideIcon>> = {
  "getting-started": Rocket,
  organizations: Building2,
  projects: FolderPlus,
  sharing: Share2,
  mcp: Bot,
  "self-hosting": Server,
};
