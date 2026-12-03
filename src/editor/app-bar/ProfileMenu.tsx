import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ProfileAvatar,
  SettingsDialog,
  useAccountLinkResult,
  useUser,
  type SettingsSectionId,
} from "@/features/account";
import {
  ExternalLink,
  Keyboard,
  LogOut,
  Palette,
  Settings,
} from "lucide-react";
import { useTheme } from "next-themes";
import { useState } from "react";
import { useTranslations } from "next-intl";

const FOLLOW_URL = "https://twitter.com/ivanglpz";

const THEME_OPTIONS = ["light", "dark", "system"] as const;

const ITEM_CLASS = "gap-2 text-xs";

interface ProfileMenuProps {
  readonly onLogout: () => void;
}

interface ProfileMenuContentProps {
  readonly fullName: string | undefined;
  readonly email: string | undefined;
  readonly onOpenSettings: () => void;
  readonly onOpenShortcuts: () => void;
  readonly onLogout: () => void;
}

function useProfileSettings() {
  const [trigger, setTrigger] = useState<HTMLButtonElement | null>(null);

  const [settings, setSettings] = useState<{
    readonly isOpen: boolean;
    readonly section: SettingsSectionId;
  }>({ isOpen: false, section: "profile" });

  const handleOpenSettings = () =>
    setSettings({ isOpen: true, section: "profile" });
  const handleOpenShortcuts = () =>
    setSettings({ isOpen: true, section: "shortcuts" });
  const handleSettingsOpenChange = (isOpen: boolean) =>
    setSettings((previous) => ({ ...previous, isOpen }));
  const handleSettingsCloseAutoFocus = (event: Event) => {
    event.preventDefault();
    trigger?.focus();
  };
  const handleAccountLinkResult = () =>
    setSettings({ isOpen: true, section: "connections" });

  useAccountLinkResult(handleAccountLinkResult);

  return {
    setTrigger,
    settings,
    handleOpenSettings,
    handleOpenShortcuts,
    handleSettingsOpenChange,
    handleSettingsCloseAutoFocus,
  };
}

function ThemeSubMenu() {
  const tThemes = useTranslations("settings.appearance.themes");
  const t = useTranslations("editor.appBar");
  const { theme, setTheme } = useTheme();

  const currentTheme = theme ?? "system";
  const currentThemeOption =
    THEME_OPTIONS.find((option) => option === currentTheme) ?? "system";

  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger className={ITEM_CLASS}>
        <Palette className="size-3.5 text-muted-foreground" />
        {t("theme")}
        <span className="flex-1 pr-1 text-right text-2xs text-subtle">
          {tThemes(currentThemeOption)}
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

interface ProfileMenuHeaderProps {
  readonly fullName: string | undefined;
  readonly email: string | undefined;
}

function ProfileMenuHeader({ fullName, email }: ProfileMenuHeaderProps) {
  return (
    <DropdownMenuLabel className="flex items-center gap-2 font-normal">
      <ProfileAvatar size="md" previewUrl={null} />
      <div className="flex min-w-0 flex-col">
        <p title={fullName} className="truncate text-xs font-medium text-text">
          {fullName}
        </p>
        <p title={email} className="truncate text-2xs text-subtle">
          {email}
        </p>
      </div>
    </DropdownMenuLabel>
  );
}

function ProfileMenuContent({
  fullName,
  email,
  onOpenSettings,
  onOpenShortcuts,
  onLogout,
}: ProfileMenuContentProps) {
  const t = useTranslations("editor.appBar");

  return (
    <DropdownMenuContent align="end" className="w-60 rounded-lg">
      <ProfileMenuHeader fullName={fullName} email={email} />
      <DropdownMenuSeparator />
      <DropdownMenuItem className={ITEM_CLASS} onSelect={onOpenSettings}>
        <Settings />
        {t("settings")}
      </DropdownMenuItem>
      <DropdownMenuItem className={ITEM_CLASS} onSelect={onOpenShortcuts}>
        <Keyboard />
        {t("keyboardShortcuts")}
      </DropdownMenuItem>
      <ThemeSubMenu />
      <DropdownMenuItem asChild className={ITEM_CLASS}>
        <a href={FOLLOW_URL} target="_blank" rel="noopener noreferrer">
          <ExternalLink />
          {t("followOnX")}
        </a>
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem className={ITEM_CLASS} onSelect={onLogout}>
        <LogOut />
        {t("logOut")}
      </DropdownMenuItem>
    </DropdownMenuContent>
  );
}

interface ProfileMenuTriggerProps {
  readonly setTrigger: (element: HTMLButtonElement | null) => void;
  readonly disabled: boolean;
}

function ProfileMenuTrigger({ setTrigger, disabled }: ProfileMenuTriggerProps) {
  const t = useTranslations("editor.appBar");

  return (
    <DropdownMenuTrigger
      ref={setTrigger}
      aria-label={t("accountMenu")}
      disabled={disabled}
      className="flex shrink-0 cursor-pointer items-center justify-center rounded-full outline-none ring-1 ring-edge transition-shadow hover:ring-2 hover:ring-brand/40 focus-visible:ring-2 focus-visible:ring-brand/60 motion-reduce:transition-none"
    >
      <ProfileAvatar size="sm" previewUrl={null} />
    </DropdownMenuTrigger>
  );
}

export function ProfileMenu({ onLogout }: ProfileMenuProps) {
  const user = useUser();
  const profileSettings = useProfileSettings();

  const profile = user.data ?? null;

  return (
    <>
      <SettingsDialog
        open={profileSettings.settings.isOpen}
        initialSection={profileSettings.settings.section}
        onOpenChange={profileSettings.handleSettingsOpenChange}
        onCloseAutoFocus={profileSettings.handleSettingsCloseAutoFocus}
      />
      <DropdownMenu>
        <ProfileMenuTrigger
          setTrigger={profileSettings.setTrigger}
          disabled={user.isPending}
        />
        <ProfileMenuContent
          fullName={profile?.fullName}
          email={profile?.email}
          onOpenSettings={profileSettings.handleOpenSettings}
          onOpenShortcuts={profileSettings.handleOpenShortcuts}
          onLogout={onLogout}
        />
      </DropdownMenu>
    </>
  );
}
