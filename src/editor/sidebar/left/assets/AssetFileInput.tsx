import { ASSET_UPLOAD_ACCEPT } from "@/features/assets";
import type { ChangeEvent, RefObject } from "react";

interface AssetFileInputProps {
  readonly inputRef: RefObject<HTMLInputElement | null>;
  readonly onFiles: (files: readonly File[]) => void;
}

export function AssetFileInput({ inputRef, onFiles }: AssetFileInputProps) {
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const files = [...(input.files ?? [])];
    Object.assign(input, { value: "" });
    if (files.length > 0) onFiles(files);
  };

  return (
    <input
      ref={inputRef}
      type="file"
      multiple
      accept={ASSET_UPLOAD_ACCEPT}
      tabIndex={-1}
      aria-hidden="true"
      className="sr-only"
      onChange={handleChange}
    />
  );
}
