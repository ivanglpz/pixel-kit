import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  LOCALE_COOKIE,
  LOCALE_COOKIE_MAX_AGE_DAYS,
  LOCALE_NAMES,
  LOCALES,
  isLocale,
  toLocale,
} from "@/i18n/config";
import Cookies from "js-cookie";
import { Languages } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/router";

interface LocaleMenuProps {
  readonly locale: ReturnType<typeof toLocale>;
  readonly label: string;
  readonly onChange: (value: string) => void;
}

function LocaleMenu({ locale, label, onChange }: LocaleMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="ghost" size="sm" aria-label={label}>
          <Languages />
          {LOCALE_NAMES[locale]}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup value={locale} onValueChange={onChange}>
          {LOCALES.map((option) => (
            <DropdownMenuRadioItem key={option} value={option} lang={option}>
              {LOCALE_NAMES[option]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function LocaleSwitcher() {
  const router = useRouter();
  const t = useTranslations("common");

  const locale = toLocale(router.locale);

  const handleLocaleChange = (value: string) => {
    if (!isLocale(value) || value === locale) return;
    Cookies.set(LOCALE_COOKIE, value, {
      expires: LOCALE_COOKIE_MAX_AGE_DAYS,
      sameSite: "lax",
    });
    void router.push(
      { pathname: router.pathname, query: router.query },
      router.asPath,
      { locale: value, scroll: false },
    );
  };

  return (
    <LocaleMenu
      locale={locale}
      label={t("language")}
      onChange={handleLocaleChange}
    />
  );
}
