import { selectCurrentPageId, selectPageColor } from "../../bridge/selectors";
import { useCoreSelector } from "../../bridge/useCoreSelector";
import { useDispatch } from "../../bridge/useDispatch";
import { ColorInput } from "../primitives/ColorInput";
import { PropertySection } from "../primitives/PropertySection";
import { CodeExportButtons } from "./sections/CodeExportButtons";
import { useTranslations } from "next-intl";

export function PageInspector() {
  const t = useTranslations("editor.inspector");
  const dispatch = useDispatch();

  const pageId = useCoreSelector("doc", selectCurrentPageId);
  const color = useCoreSelector("doc", selectPageColor);

  if (pageId === null || color === null) return null;

  const handleChange = (nextColor: string) => {
    dispatch({ kind: "setPageColor", pageId, color: nextColor });
  };

  return (
    <>
      <PropertySection title={t("canvas")}>
        <ColorInput
          aria-label={t("canvasColor")}
          value={color}
          onCommit={handleChange}
        />
      </PropertySection>
      <PropertySection title={t("export")}>
        <CodeExportButtons scope="page" />
      </PropertySection>
    </>
  );
}
