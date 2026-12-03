import { Keyboard, Palette, Settings2 } from "lucide-react";
import { useTheme } from "next-themes";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ShortcutsSettings } from "@/features/account";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { IconButton } from "@/components/ui/icon-button";

const THEME_OPTIONS = ["light", "dark", "system"] as const;

const ITEM_CLASS = "gap-2 text-xs";

function ThemeSubmenu() {
  const t = useTranslations("editor.guest.appBar");
  const tThemes = useTranslations("settings.appearance.themes");
  const { theme, setTheme } = useTheme();

  const currentTheme =
    THEME_OPTIONS.find((option) => option === theme) ?? "system";

  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger className={ITEM_CLASS}>
        <Palette className="size-3.5 text-muted-foreground" />
        {t("theme")}
        <span className="flex-1 pr-1 text-right text-2xs text-subtle">
          {tThemes(currentTheme)}
        </span>
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent>
        <DropdownMenuRadioGroup value={currentTheme} onValueChange={setTheme}>
          {THEME_OPTIONS.map((option) => (
            <DropdownMenuRadioItem
              key={option}
              value={option}
              className="text-xs"
            >
              {tThemes(option)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}

interface ShortcutsDialogProps {
  readonly isOpen: boolean;
  readonly onOpenChange: (isOpen: boolean) => void;
}

function ShortcutsDialog({ isOpen, onOpenChange }: ShortcutsDialogProps) {
  const t = useTranslations("editor.guest.appBar");

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("keyboardShortcuts")}</DialogTitle>
        </DialogHeader>
        <ShortcutsSettings />
      </DialogContent>
    </Dialog>
  );
}

export function GuestSettingsMenu() {
  const t = useTranslations("editor.guest.appBar");
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);

  const handleOpenShortcuts = () => setIsShortcutsOpen(true);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <IconButton aria-label={t("settings")}>
            <Settings2 />
          </IconButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52 rounded-lg">
          <DropdownMenuItem
            className={ITEM_CLASS}
            onSelect={handleOpenShortcuts}
          >
            <Keyboard />
            {t("keyboardShortcuts")}
          </DropdownMenuItem>
          <ThemeSubmenu />
        </DropdownMenuContent>
      </DropdownMenu>
      <ShortcutsDialog
        isOpen={isShortcutsOpen}
        onOpenChange={setIsShortcutsOpen}
      />
    </>
  );
}
