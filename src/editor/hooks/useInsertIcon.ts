import { toast } from "sonner";
import { formatIconName } from "../icon-catalogs/icon-name";
import {
  buildSanitizedIconSvg,
  type LoadedIconSet,
} from "../icon-catalogs/registry";
import type { IconVariant } from "../icon-catalogs/types";
import type { SanitizedSvg } from "../utils/sanitize-svg";
import { useRecentIcons } from "./useRecentIcons";
import { useTranslations } from "next-intl";

export type IconPickHandler = (svg: SanitizedSvg, name: string) => void;

export function useInsertIcon(onPick: IconPickHandler) {
  const t = useTranslations("editor.toasts");
  const { pushRecentIcon } = useRecentIcons();

  const insertIcon = (
    set: LoadedIconSet,
    name: string,
    variant: IconVariant,
  ): boolean => {
    const svg = buildSanitizedIconSvg(set, name, variant);
    if (svg === null) {
      toast.error(t("iconLoadFailed"));
      return false;
    }
    onPick(svg, formatIconName(set.catalogId, name));
    pushRecentIcon({ catalogId: set.catalogId, name, variant });
    return true;
  };

  return insertIcon;
}
