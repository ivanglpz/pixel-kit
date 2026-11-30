import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { IconButton } from "@/components/ui/icon-button";
import { cn } from "@/lib/utils";
import {
  KeyRound,
  Keyboard,
  Link2,
  Palette,
  User,
  X,
  type LucideIcon,
} from "lucide-react";
import { useRef, useState } from "react";
import { AccessTokensSettings } from "./AccessTokensSettings";
import { AppearanceSettings } from "./AppearanceSettings";
import { ConnectedAccountsSettings } from "./ConnectedAccountsSettings";
import { ProfileSettings } from "./ProfileSettings";
import { ShortcutsSettings } from "./ShortcutsSettings";
import { useTranslations } from "next-intl";

export type SettingsSectionId =
  | "profile"
  | "connections"
  | "appearance"
  | "shortcuts"
  | "tokens";

type LeaveBlocker = "profile" | "token";

type PendingAction =
  | { readonly kind: "close"; readonly blocker: LeaveBlocker }
  | {
      readonly kind: "section";
      readonly section: SettingsSectionId;
      readonly blocker: LeaveBlocker;
    };

interface SectionItem {
  readonly id: SettingsSectionId;
  readonly icon: LucideIcon;
}

interface SectionGroup {
  readonly id: "account" | "preferences" | "integrations";
  readonly items: readonly SectionItem[];
}

const SECTION_GROUPS: readonly SectionGroup[] = [
  {
    id: "account",
    items: [
      { id: "profile", icon: User },
      { id: "connections", icon: Link2 },
    ],
  },
  {
    id: "preferences",
    items: [
      { id: "appearance", icon: Palette },
      { id: "shortcuts", icon: Keyboard },
    ],
  },
  {
    id: "integrations",
    items: [{ id: "tokens", icon: KeyRound }],
  },
];

function resolveLeaveBlocker(
  isProfileDirty: boolean,
  isTokenRevealed: boolean,
): LeaveBlocker | null {
  if (isProfileDirty) return "profile";
  if (isTokenRevealed) return "token";
  return null;
}

interface SettingsDialogProps {
  readonly open: boolean;
  readonly initialSection: SettingsSectionId;
  readonly onOpenChange: (open: boolean) => void;
  readonly onCloseAutoFocus: (event: Event) => void;
}

type SettingsContentProps = Omit<SettingsDialogProps, "open">;

function SettingsSectionView({
  section,
  onProfileDirtyChange,
  onTokenRevealChange,
  onNavigate,
}: {
  readonly section: SettingsSectionId;
  readonly onProfileDirtyChange: (isDirty: boolean) => void;
  readonly onTokenRevealChange: (isRevealed: boolean) => void;
  readonly onNavigate: (section: SettingsSectionId) => void;
}) {
  if (section === "profile") {
    return (
      <ProfileSettings
        onDirtyChange={onProfileDirtyChange}
        onManageAccounts={() => onNavigate("connections")}
      />
    );
  }
  if (section === "connections") return <ConnectedAccountsSettings />;
  if (section === "appearance") return <AppearanceSettings />;
  if (section === "tokens") {
    return <AccessTokensSettings onRevealChange={onTokenRevealChange} />;
  }
  return <ShortcutsSettings />;
}

function SettingsContent({
  initialSection,
  onOpenChange,
  onCloseAutoFocus,
}: SettingsContentProps) {
  const t = useTranslations("settings");
  const activeNavRef = useRef<HTMLButtonElement>(null);

  const [section, setSection] = useState(initialSection);
  const [isProfileDirty, setIsProfileDirty] = useState(false);
  const [isTokenRevealed, setIsTokenRevealed] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(
    null,
  );

  const leaveBlocker = resolveLeaveBlocker(isProfileDirty, isTokenRevealed);
  const blocker = pendingAction === null ? null : pendingAction.blocker;

  const handleSelectSection = (nextSection: SettingsSectionId) => {
    if (nextSection === section) return;
    if (leaveBlocker !== null) {
      setPendingAction({
        kind: "section",
        section: nextSection,
        blocker: leaveBlocker,
      });
      return;
    }
    setSection(nextSection);
  };

  const handleRequestClose = () => {
    if (leaveBlocker !== null) {
      setPendingAction({ kind: "close", blocker: leaveBlocker });
      return;
    }
    onOpenChange(false);
  };

  const handleDiscardDialogOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) setPendingAction(null);
  };

  const handleDiscard = () => {
    setIsProfileDirty(false);
    setIsTokenRevealed(false);
    setPendingAction(null);
    if (pendingAction?.kind === "section") setSection(pendingAction.section);
    if (pendingAction?.kind === "close") onOpenChange(false);
  };

  const handleOpenAutoFocus = (event: Event) => {
    event.preventDefault();
    activeNavRef.current?.focus();
  };

  const handleEscapeKeyDown = (event: KeyboardEvent) => {
    if (leaveBlocker === null) return;
    event.preventDefault();
    handleRequestClose();
  };

  const handlePointerDownOutside = (event: Event) => {
    if (leaveBlocker === null) return;
    event.preventDefault();
    handleRequestClose();
  };

  return (
    <>
      <DialogContent
        onOpenAutoFocus={handleOpenAutoFocus}
        onCloseAutoFocus={onCloseAutoFocus}
        onEscapeKeyDown={handleEscapeKeyDown}
        onPointerDownOutside={handlePointerDownOutside}
        className="h-[min(620px,calc(100vh-4rem))] w-[calc(100vw-2rem)] max-w-[820px] grid-rows-[auto_minmax(0,1fr)] gap-0 overflow-hidden p-0 sm:grid-cols-[208px_minmax(0,1fr)] sm:grid-rows-1"
      >
        <nav
          aria-label={t("sectionsNav")}
          className="flex flex-col gap-3 border-b border-edge bg-bg/50 p-3 sm:border-r sm:border-b-0"
        >
          <div className="px-2 pt-1">
            <DialogTitle className="text-sm">{t("title")}</DialogTitle>
            <DialogDescription className="sr-only">
              {t("description")}
            </DialogDescription>
          </div>
          <div className="flex gap-3 overflow-x-auto sm:flex-col sm:overflow-visible">
            {SECTION_GROUPS.map((group) => (
              <div key={group.id} className="flex gap-1 sm:flex-col">
                <p className="hidden px-2 pb-1 text-2xs font-medium tracking-wide text-faint uppercase sm:block">
                  {t(`groups.${group.id}`)}
                </p>
                {group.items.map((item) => {
                  const isActive = item.id === section;
                  return (
                    <Button
                      key={item.id}
                      ref={isActive ? activeNavRef : undefined}
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-current={isActive ? "page" : undefined}
                      onClick={() => handleSelectSection(item.id)}
                      className={cn(
                        "justify-start gap-2 text-xs focus-visible:ring-2 focus-visible:ring-brand/60",
                        isActive && "bg-selected text-text hover:bg-selected",
                      )}
                    >
                      <item.icon aria-hidden="true" className="size-3.5" />
                      {t(`sections.${item.id}`)}
                    </Button>
                  );
                })}
              </div>
            ))}
          </div>
        </nav>
        <div className="relative flex min-h-0 flex-col">
          <SettingsSectionView
            key={section}
            section={section}
            onProfileDirtyChange={setIsProfileDirty}
            onTokenRevealChange={setIsTokenRevealed}
            onNavigate={handleSelectSection}
          />
          <IconButton
            aria-label={t("close")}
            className="absolute top-3 right-3"
            onClick={handleRequestClose}
          >
            <X aria-hidden="true" />
          </IconButton>
        </div>
      </DialogContent>
      <AlertDialog
        open={pendingAction !== null}
        onOpenChange={handleDiscardDialogOpenChange}
      >
        {blocker !== null && (
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t(`leave.${blocker}.title`)}</AlertDialogTitle>
              <AlertDialogDescription>
                {t(`leave.${blocker}.description`)}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>
                {t(`leave.${blocker}.cancel`)}
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDiscard}
                className="bg-destructive text-white hover:bg-destructive/90"
              >
                {t(`leave.${blocker}.confirm`)}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        )}
      </AlertDialog>
    </>
  );
}

export function SettingsDialog({
  open,
  initialSection,
  onOpenChange,
  onCloseAutoFocus,
}: SettingsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        <SettingsContent
          initialSection={initialSection}
          onOpenChange={onOpenChange}
          onCloseAutoFocus={onCloseAutoFocus}
        />
      )}
    </Dialog>
  );
}
