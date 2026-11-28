import { ImageIcon, Smile } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { IconButton } from "@/components/ui/icon-button";
import {
  useSelectedKinds,
  useSelectedValue,
} from "../../../bridge/useSelectedProps";
import { useUpdateSelected } from "../../../bridge/useUpdateNodes";
import { inspectorSectionsFor } from "../../../utils/inspector";
import { loadSvgImage } from "../../../utils/svg-image";
import { PropertySection } from "../../primitives/PropertySection";
import { ColorInput } from "../../primitives/ColorInput";
import { IconPickerDialog } from "../dialogs/IconPickerDialog";
import { ImagePickerDialog } from "../dialogs/ImagePickerDialog";

export function FillSection() {
  const updateSelected = useUpdateSelected();

  const [isIconDialogOpen, setIsIconDialogOpen] = useState(false);
  const [isImageDialogOpen, setIsImageDialogOpen] = useState(false);

  const kinds = useSelectedKinds();
  const fillColor = useSelectedValue("fillColor");

  const { fill } = inspectorSectionsFor(kinds);

  const handlePickIcon = (svg: string, name: string) => {
    setIsIconDialogOpen(false);
    loadSvgImage(svg).then(
      (image) => updateSelected({ image: { ...image, name } }),
      () => toast.error("Couldn't load the icon"),
    );
  };

  return (
    <PropertySection
      title="Fill"
      actions={
        <>
          {fill === "icon" ? (
            <IconButton
              aria-label="Choose icon"
              size="icon-xs"
              onClick={() => setIsIconDialogOpen(true)}
            >
              <Smile />
            </IconButton>
          ) : null}
          {fill === "image" ? (
            <IconButton
              aria-label="Choose image"
              size="icon-xs"
              onClick={() => setIsImageDialogOpen(true)}
            >
              <ImageIcon />
            </IconButton>
          ) : null}
        </>
      }
    >
      {fill === "icon" ? (
        <IconPickerDialog
          isOpen={isIconDialogOpen}
          onClose={() => setIsIconDialogOpen(false)}
          onPick={handlePickIcon}
        />
      ) : null}
      {fill === "image" ? (
        <ImagePickerDialog
          isOpen={isImageDialogOpen}
          onClose={() => setIsImageDialogOpen(false)}
          onPick={(image) => updateSelected({ image })}
        />
      ) : null}
      {fill !== "icon" ? (
        <ColorInput
          aria-label="Fill color"
          value={fillColor}
          onCommit={(next) => updateSelected({ fillColor: next })}
        />
      ) : null}
    </PropertySection>
  );
}
