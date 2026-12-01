import { MousePointerClick, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

interface GalleryEditInviteProps {
  readonly onDismiss: () => void;
}

export function GalleryEditInvite({ onDismiss }: GalleryEditInviteProps) {
  const t = useTranslations("editor.guest.galleryInvite");

  return (
    <div
      role="status"
      className="pointer-events-none absolute inset-x-0 top-3 z-10 flex justify-center px-4"
    >
      <div className="pointer-events-auto flex max-w-full items-center gap-2 rounded-lg border border-edge bg-panel py-1.5 pr-1.5 pl-3 text-xs text-text shadow-md animate-in fade-in-0 slide-in-from-top-2 duration-300 motion-reduce:animate-none">
        <MousePointerClick
          aria-hidden="true"
          className="size-4 shrink-0 text-brand"
        />
        <p className="min-w-0">
          <span className="font-semibold">{t("title")}</span>{" "}
          <span className="text-subtle">{t("body")}</span>
        </p>
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label={t("dismiss")}
          onClick={onDismiss}
        >
          <X aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
