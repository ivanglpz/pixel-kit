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

const FILL_TARGETS = [{ prop: "fillColor", label: "Fill color" }] as const;

export function FillSection() {
  const updateSelected = useUpdateSelected();

  const [isImageDialogOpen, setIsImageDialogOpen] = useState(false);

  const kinds = useSelectedKinds();
  const fillColor = useSelectedValue("fillColor");

  const { fill } = inspectorSectionsFor(kinds);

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
    <PropertySection
      title="Fill"
      actions={
        <>
          {fill === "image" ? (
            <IconButton
              aria-label="Choose image"
              size="icon-xs"
              onClick={() => setIsImageDialogOpen(true)}
            >
              <ImageIcon />
            </IconButton>
          ) : null}
          {fill !== "icon" ? (
            <ApplyVariableButton targets={FILL_TARGETS} />
          ) : null}
        </>
      }
    >
      {fill === "icon" ? <IconPickerPopover onPick={handlePickIcon} /> : null}
      {fill === "image" ? (
        <ImagePickerDialog
          isOpen={isImageDialogOpen}
          onClose={() => setIsImageDialogOpen(false)}
          onPick={(image) => updateSelected({ image })}
        />
      ) : null}
      {fill !== "icon" ? (
        <VariableBoundField prop="fillColor" label="Fill color">
          <ColorInput
            aria-label="Fill color"
            value={fillColor}
            onCommit={(next) => updateSelected({ fillColor: next })}
          />
        </VariableBoundField>
      ) : null}
    </PropertySection>
  );
}
