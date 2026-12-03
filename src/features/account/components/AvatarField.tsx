import { Button } from "@/components/ui/button";
import { ProfileAvatar } from "./ProfileAvatar";
import { AVATAR_MIME_TYPES } from "@/domain/account";
import { Camera } from "lucide-react";
import { useRef, useState } from "react";
import { useTranslations } from "next-intl";

const ACCEPTED_TYPES = AVATAR_MIME_TYPES.join(",");

interface AvatarFieldProps {
  readonly previewUrl: string | null;
  readonly canRemove: boolean;
  readonly error: string | null;
  readonly isBusy: boolean;
  readonly onPick: (file: File) => void;
  readonly onRemove: () => void;
}

export function AvatarField({
  previewUrl,
  canRemove,
  error,
  isBusy,
  onPick,
  onRemove,
}: AvatarFieldProps) {
  const t = useTranslations("settings.profile");
  const inputRef = useRef<HTMLInputElement>(null);
  const [inputKey, setInputKey] = useState(0);

  const handleChoose = () => inputRef.current?.click();

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setInputKey((key) => key + 1);
    if (file !== null) onPick(file);
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-4">
        <input
          key={inputKey}
          ref={inputRef}
          type="file"
          accept={ACCEPTED_TYPES}
          tabIndex={-1}
          aria-hidden="true"
          className="hidden"
          onChange={handleChange}
        />
        <button
          type="button"
          aria-label={t("changePhoto")}
          disabled={isBusy}
          onClick={handleChoose}
          className="group relative shrink-0 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-brand/60 disabled:opacity-50"
        >
          <ProfileAvatar size="xl" previewUrl={previewUrl} />
          <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none">
            <Camera aria-hidden="true" className="size-5" />
          </span>
        </button>
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-xs"
              disabled={isBusy}
              onClick={handleChoose}
            >
              {t("uploadPhoto")}
            </Button>
            {canRemove && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-xs"
                disabled={isBusy}
                onClick={onRemove}
              >
                {t("removePhoto")}
              </Button>
            )}
          </div>
          <p className="text-2xs text-subtle">
            {previewUrl === null ? t("photoHint") : t("photoPending")}
          </p>
        </div>
      </div>
      {error !== null && (
        <p role="alert" className="text-2xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
