import { Button } from "@/components/ui/button";
import { Building2, Plus } from "lucide-react";
import { useTranslations } from "next-intl";

export function NoOrganizationState({
  onCreateOrganization,
}: {
  readonly onCreateOrganization: () => void;
}) {
  const t = useTranslations("dashboard.noOrganization");
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-field">
        <Building2 aria-hidden="true" className="size-5 text-faint" />
      </span>
      <div className="flex flex-col gap-1">
        <p className="text-sm font-semibold">
          {t("title")}
        </p>
        <p className="text-xs text-subtle">
          {t("description")}
        </p>
      </div>
      <Button
        type="button"
        size="sm"
        className="bg-brand text-xs text-on-brand hover:bg-brand/90"
        onClick={onCreateOrganization}
      >
        <Plus aria-hidden="true" />
        {t("create")}
      </Button>
    </div>
  );
}
