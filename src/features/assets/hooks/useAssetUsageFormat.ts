import type { AssetUsage } from "@/domain/assets";
import {
  summarizeAssetUsage,
  summarizeSeveralAssetsUsage,
} from "../utils/asset-usage-view";
import { useTranslations } from "next-intl";

export function useAssetUsageFormat() {
  const t = useTranslations("assets.usage");

  const formatLayers = (count: number) => t("layers", { count });

  const formatUsage = (
    usage: AssetUsage,
    currentProjectId: string | null,
  ): string => {
    const summary = summarizeAssetUsage(usage, currentProjectId);
    if (summary.kind === "unused") return t("unused");
    const layers = formatLayers(summary.layerCount);
    if (summary.kind === "several-projects") {
      return t("acrossProjects", { layers, count: summary.projectCount });
    }
    if (summary.projectName === null) return t("inThisProject", { layers });
    return t("inProject", { layers, project: summary.projectName });
  };

  const formatSeveralUsage = (usages: readonly AssetUsage[]): string => {
    const summary = summarizeSeveralAssetsUsage(usages);
    if (summary.kind === "unused") return t("unused");
    const layers = formatLayers(summary.layerCount);
    if (summary.projectCount === 1) {
      return t("severalInProject", {
        count: summary.usedCount,
        layers,
        project: summary.projectName,
      });
    }
    return t("severalAcrossProjects", {
      count: summary.usedCount,
      layers,
      projects: summary.projectCount,
    });
  };

  return { formatLayers, formatUsage, formatSeveralUsage };
}
