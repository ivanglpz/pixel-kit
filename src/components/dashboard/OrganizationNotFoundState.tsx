import { Button } from "@/components/ui/button";
import { buildHomeHref } from "@/utils/organizationRoutes";
import { Building2 } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";

export function OrganizationNotFoundState() {
  const t = useTranslations("dashboard.organizationNotFound");
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-field">
        <Building2 aria-hidden="true" className="size-5 text-faint" />
      </span>
      <div className="flex flex-col gap-1">
        <p className="text-sm font-semibold">{t("title")}</p>
        <p className="text-xs text-subtle">
          {t("description")}
        </p>
      </div>
      <Button asChild variant="outline" size="sm" className="text-xs">
        <Link href={buildHomeHref()}>{t("goHome")}</Link>
      </Button>
    </div>
  );
}
