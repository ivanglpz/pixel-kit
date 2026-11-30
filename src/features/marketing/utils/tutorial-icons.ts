import type { TutorialSlug } from "@/config/docs";
import type { LucideIcon } from "lucide-react";
import {
  Bot,
  Building2,
  FolderPlus,
  MousePointer2,
  Rocket,
  Server,
  Share2,
} from "lucide-react";

export const TUTORIAL_ICONS: Readonly<Record<TutorialSlug, LucideIcon>> = {
  "getting-started": Rocket,
  organizations: Building2,
  projects: FolderPlus,
  editor: MousePointer2,
  sharing: Share2,
  mcp: Bot,
  "self-hosting": Server,
};
