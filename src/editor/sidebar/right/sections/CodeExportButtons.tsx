import { Braces, FileCode } from "lucide-react";
import { useTranslations } from "next-intl";
import type { CodeExportScope } from "@/analytics/events";
import { Button } from "@/components/ui/button";
import { useCopyCode } from "../../../hooks/useCopyCode";

export function CodeExportButtons({
  scope,
}: {
  readonly scope: CodeExportScope;
}) {
  const t = useTranslations("editor.inspector");
  const copyCode = useCopyCode(scope);

  return (
    <div className="flex flex-col gap-1.5">
      <div className="grid grid-cols-2 gap-1.5">
        <Button
          type="button"
          variant="secondary"
          className="h-7 text-xs"
          onClick={() => copyCode("react")}
        >
          <Braces className="size-3.5" />
          {t("copyReact")}
        </Button>
        <Button
          type="button"
          variant="secondary"
          className="h-7 text-xs"
          onClick={() => copyCode("html")}
        >
          <FileCode className="size-3.5" />
          {t("copyHtml")}
        </Button>
      </div>
      <p className="text-[11px] leading-4 text-subtle">{t("copyCodeHint")}</p>
    </div>
  );
}
