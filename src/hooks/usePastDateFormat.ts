import { describePastDate, type FormattedDate } from "@/utils/past-date";
import { useLocale, useTranslations } from "next-intl";

export function usePastDateFormat() {
  const locale = useLocale();
  const t = useTranslations("common.dates");

  const formatPastDate = (isoDate: string, now: Date): FormattedDate => {
    const past = describePastDate(isoDate, now, locale);
    if (past.kind === "invalid") return { label: t("recently"), title: "" };
    if (past.kind === "justNow")
      return { label: t("justNow"), title: past.title };
    return { label: past.label, title: past.title };
  };

  const formatEditedAt = (updatedAt: string, now: Date): FormattedDate => {
    const { label, title } = formatPastDate(updatedAt, now);
    return { label: t("edited", { when: label }), title };
  };

  return { formatPastDate, formatEditedAt };
}
