import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import type { CreatedAccessToken } from "@/domain/access-tokens";
import { TriangleAlert } from "lucide-react";
import { ConnectInstructions } from "./ConnectInstructions";
import { CopyField } from "./CopyField";
import { useTranslations } from "next-intl";

interface NewTokenRevealProps {
  readonly token: CreatedAccessToken;
  readonly onDone: () => void;
}

export function NewTokenReveal({ token, onDone }: NewTokenRevealProps) {
  const t = useTranslations("settings.tokens");
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <p className="flex items-center gap-2 text-xs">
          <TriangleAlert aria-hidden="true" className="size-3.5 shrink-0" />
          {t("copyNow")}
        </p>
        <CopyField
          id="new-access-token"
          label={t("tokenLabel", { name: token.name })}
          value={token.token}
          copyLabel={t("copy")}
          copiedMessage={t("copied")}
          display="input"
          autoFocus
          onCopy={null}
        />
      </div>
      <Separator />
      <ConnectInstructions
        token={token.token}
        origin={null}
        surface="settings"
      />
      <div className="flex justify-end">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="text-xs"
          onClick={onDone}
        >
          {t("done")}
        </Button>
      </div>
    </div>
  );
}
