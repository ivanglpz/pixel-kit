import { FEATURES } from "@/config/features";
import { useLeftSidebarTab } from "@/editor/hooks/useLeftSidebarTab";
import type { ResourceSegment } from "../resource-segment-store";
import { useTranslations } from "next-intl";
import { SegmentedControl } from "../../primitives/SegmentedControl";
import { AssetsPanel } from "./AssetsPanel";
import { ComponentLibraryPanel } from "./ComponentLibraryPanel";

export function ResourcesPanel() {
  const t = useTranslations("editor.components.library");
  const { resourceSegment, setResourceSegment } = useLeftSidebarTab();

  if (!FEATURES.designComponents) return <AssetsPanel />;

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="px-2 pt-2 pb-1">
        <SegmentedControl
          aria-label={t("segmentLabel")}
          value={resourceSegment}
          options={[
            { value: "components", label: t("components"), icon: null },
            { value: "images", label: t("images"), icon: null },
          ]}
          onChange={(segment: ResourceSegment) => setResourceSegment(segment)}
        />
      </div>
      {resourceSegment === "components" ? (
        <ComponentLibraryPanel />
      ) : (
        <AssetsPanel />
      )}
    </div>
  );
}
