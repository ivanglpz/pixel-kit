import { cn } from "@/lib/utils";
import { Upload } from "lucide-react";
import { useState, type DragEvent, type ReactNode } from "react";
import { useTranslations } from "next-intl";

const FILES_TYPE = "Files";

interface AssetsDropZoneProps {
  readonly isEnabled: boolean;
  readonly onFiles: (files: readonly File[]) => void;
  readonly className: string;
  readonly children: ReactNode;
}

function carriesFiles(event: DragEvent<HTMLElement>): boolean {
  return [...event.dataTransfer.types].includes(FILES_TYPE);
}

export function AssetsDropZone(props: AssetsDropZoneProps) {
  const t = useTranslations("editor.assets");
  const [isOver, setIsOver] = useState(false);
  const { isEnabled, onFiles, className, children } = props;

  const handleDragOver = (event: DragEvent<HTMLElement>) => {
    if (!isEnabled || !carriesFiles(event)) return;
    event.preventDefault();
    Object.assign(event.dataTransfer, { dropEffect: "copy" });
    setIsOver(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLElement>) => {
    const next = event.relatedTarget;
    if (next instanceof Node && event.currentTarget.contains(next)) return;
    setIsOver(false);
  };

  const handleDrop = (event: DragEvent<HTMLElement>) => {
    setIsOver(false);
    if (!isEnabled || !carriesFiles(event)) return;
    event.preventDefault();
    const files = [...event.dataTransfer.files];
    if (files.length > 0) onFiles(files);
  };

  return (
    <div
      className={cn("relative", className)}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {children}
      {isEnabled && isOver && (
        <div className="pointer-events-none absolute inset-2 flex flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-brand bg-brand-soft text-center">
          <Upload aria-hidden="true" className="size-5 text-brand" />
          <p className="text-xs font-medium text-text">{t("drop")}</p>
        </div>
      )}
    </div>
  );
}
