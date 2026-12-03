import { ImageIcon } from "lucide-react";
import { useState } from "react";
import { IconButton } from "@/components/ui/icon-button";
import {
  useSelectedKinds,
  useSelectedValue,
} from "../../../bridge/useSelectedProps";
import { useUpdateSelected } from "../../../bridge/useUpdateNodes";
import { inspectorSectionsFor } from "../../../utils/inspector";
import type { SanitizedSvg } from "../../../utils/sanitize-svg";
import { SVG } from "../../../utils/svg";
import { PropertySection } from "../../primitives/PropertySection";
import { ColorInput } from "../../primitives/ColorInput";
import { IconPickerPopover } from "../dialogs/IconPickerPopover";
import { ImagePickerDialog } from "../dialogs/ImagePickerDialog";
import { ApplyVariableButton } from "../fields/ApplyVariableButton";
import { VariableBoundField } from "../fields/VariableBoundField";
import { useTranslations } from "next-intl";

type FillKind = ReturnType<typeof inspectorSectionsFor>["fill"];

const FILL_TARGETS = ["fillColor"] as const;

export function FillSection() {
  const t = useTranslations("editor.inspector");
  const [isImageDialogOpen, setIsImageDialogOpen] = useState(false);
  const { fill } = inspectorSectionsFor(useSelectedKinds());

  return (
    <PropertySection
      title={t("fill")}
      actions={
        <FillActions
          fill={fill}
          onChooseImage={() => setIsImageDialogOpen(true)}
        />
      }
    >
      <FillContent
        fill={fill}
        isImageDialogOpen={isImageDialogOpen}
        onCloseImage={() => setIsImageDialogOpen(false)}
      />
    </PropertySection>
  );
}

function FillActions({
  fill,
  onChooseImage,
}: {
  readonly fill: FillKind;
  readonly onChooseImage: () => void;
}) {
  const t = useTranslations("editor.inspector");

  return (
    <>
      {fill === "image" ? (
        <IconButton
          aria-label={t("chooseImage")}
          size="icon-xs"
          onClick={onChooseImage}
        >
          <ImageIcon />
        </IconButton>
      ) : null}
      {fill !== "icon" ? <ApplyVariableButton targets={FILL_TARGETS} /> : null}
    </>
  );
}

function FillContent({
  fill,
  isImageDialogOpen,
  onCloseImage,
}: {
  readonly fill: FillKind;
  readonly isImageDialogOpen: boolean;
  readonly onCloseImage: () => void;
}) {
  const updateSelected = useUpdateSelected();

  const handlePickIcon = (svg: SanitizedSvg, name: string) => {
    updateSelected({
      image: {
        src: SVG.Encode(svg.markup),
        width: svg.width,
        height: svg.height,
        name,
      },
    });
  };

  return (
    <>
      {fill === "icon" ? <IconPickerPopover onPick={handlePickIcon} /> : null}
      {fill === "image" ? (
        <ImagePickerDialog
          isOpen={isImageDialogOpen}
          onClose={onCloseImage}
          onPick={(image) => updateSelected({ image })}
        />
      ) : null}
      {fill !== "icon" ? <FillColorField /> : null}
    </>
  );
}

function FillColorField() {
  const tProps = useTranslations("editor.props");
  const updateSelected = useUpdateSelected();
  const fillColor = useSelectedValue("fillColor");

  return (
    <VariableBoundField prop="fillColor">
      <ColorInput
        aria-label={tProps("fillColor")}
        value={fillColor}
        onCommit={(next) => updateSelected({ fillColor: next })}
      />
    </VariableBoundField>
  );
}
