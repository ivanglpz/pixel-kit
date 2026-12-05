import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ORGANIZATION_NAME_MAX_LENGTH } from "@/domain/organizations";
import { useTranslations } from "next-intl";
import { useId } from "react";

interface OrganizationNameSectionProps {
  readonly draft: string;
  readonly showError: boolean;
  readonly isDisabled: boolean;
  readonly onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
}

function NameField({
  draft,
  showError,
  isDisabled,
  onChange,
}: OrganizationNameSectionProps) {
  const t = useTranslations("organizationSettings");
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id} className="text-xs">
        {t("nameLabel")}
      </Label>
      <Input
        id={id}
        value={draft}
        maxLength={ORGANIZATION_NAME_MAX_LENGTH}
        disabled={isDisabled}
        autoComplete="off"
        aria-invalid={showError}
        aria-describedby={errorId}
        onChange={onChange}
        className="h-9 text-xs md:text-xs"
      />
      <p className="text-xs text-subtle">{t("nameHint")}</p>
      {showError && (
        <p id={errorId} role="alert" className="text-xs text-destructive">
          {t("nameError", { max: ORGANIZATION_NAME_MAX_LENGTH })}
        </p>
      )}
    </div>
  );
}

export function OrganizationNameSection(props: OrganizationNameSectionProps) {
  const t = useTranslations("organizationSettings");
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-sm font-semibold">{t("generalSection")}</h2>
        <p className="text-xs text-subtle">{t("generalSectionDescription")}</p>
      </div>
      <NameField {...props} />
    </section>
  );
}
