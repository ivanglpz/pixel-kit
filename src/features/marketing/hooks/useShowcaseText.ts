import { useLocale, useTranslations } from "next-intl";
import type { ShowcaseDesign, ShowcaseKind } from "@/utils/showcase";

export function useShowcaseText() {
  const t = useTranslations("landing.showcase");
  const locale = useLocale();

  const kindLabel = (kind: ShowcaseKind): string => t(`kinds.${kind}`);
  const imageAlt = (design: ShowcaseDesign): string =>
    t("imageAlt", {
      title: design.title,
      kind: kindLabel(design.kind).toLocaleLowerCase(locale),
    });

  return { kindLabel, imageAlt };
}
