import { ImageIcon, Smile } from "lucide-react";
import { useState } from "react";
import { IconButton } from "@/components/ui/icon-button";
import {
  useSelectedKind,
  useSelectedProps,
} from "../../bridge/useSelectedProps";
import { useUpdateSelected } from "../../bridge/useUpdateNodes";
import { SVG } from "../../utils/svg";
import { ColorField } from "./ColorField";
import { IconPickerDialog } from "./IconPickerDialog";
import { ImagePickerDialog } from "./ImagePickerDialog";
import { SectionHeader } from "./SectionHeader";
import { commonStyles } from "./styles";

export function FillSection() {
  const updateSelected = useUpdateSelected();

  const [isIconDialogOpen, setIsIconDialogOpen] = useState(false);
  const [isImageDialogOpen, setIsImageDialogOpen] = useState(false);

  const kind = useSelectedKind();
  const { fillColor } = useSelectedProps();

  const handlePickIcon = (svg: string, name: string) => {
    const src = SVG.Encode(svg);
    const icon = new Image();
    icon.onload = () => {
      updateSelected({
        image: { height: icon.height, width: icon.width, name, src },
      });
    };
    icon.src = src;
    setIsIconDialogOpen(false);
  };

  return (
    <section className={commonStyles.container}>
      <IconPickerDialog
        isOpen={isIconDialogOpen}
        onClose={() => setIsIconDialogOpen(false)}
        onPick={handlePickIcon}
      />
      <ImagePickerDialog
        isOpen={isImageDialogOpen}
        onClose={() => setIsImageDialogOpen(false)}
        onPick={(image) => updateSelected({ image })}
      />

      <SectionHeader title="Fill">
        {kind === "ICON" ? (
          <IconButton
            aria-label="Choose icon"
            size="icon-xs"
            onClick={() => setIsIconDialogOpen(true)}
          >
            <Smile />
          </IconButton>
        ) : null}
        {kind === "IMAGE" ? (
          <IconButton
            aria-label="Choose image"
            size="icon-xs"
            onClick={() => setIsImageDialogOpen(true)}
          >
            <ImageIcon />
          </IconButton>
        ) : null}
      </SectionHeader>
      {kind === "ICON" ? null : (
        <ColorField
          id="pixel-kit-fillColor"
          value={fillColor}
          onChange={(next) => updateSelected({ fillColor: next })}
        />
      )}
    </section>
  );
}
