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
  History,
  KeyRound,
  Keyboard,
  Link2,
  Palette,
  User,
  X,
  type LucideIcon,
} from "lucide-react";
import { useRef, useState, type RefObject } from "react";
import { AccessTokensSettings } from "./AccessTokensSettings";
import { AgentActivitySettings } from "./AgentActivitySettings";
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
  | "tokens"
  | "activity";

type LeaveBlocker = "profile" | "token";

type LeaveRequest =
  | { readonly kind: "close" }
  | { readonly kind: "section"; readonly section: SettingsSectionId };

type PendingAction = LeaveRequest & { readonly blocker: LeaveBlocker };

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
    items: [
      { id: "tokens", icon: KeyRound },
      { id: "activity", icon: History },
    ],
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
  if (section === "activity") return <AgentActivitySettings />;
  return <ShortcutsSettings />;
}

function useLeaveBlockers() {
  const [isProfileDirty, setIsProfileDirty] = useState(false);
  const [isTokenRevealed, setIsTokenRevealed] = useState(false);
  const leaveBlocker = resolveLeaveBlocker(isProfileDirty, isTokenRevealed);

  const clearBlockers = () => {
    setIsProfileDirty(false);
    setIsTokenRevealed(false);
  };

  return { leaveBlocker, setIsProfileDirty, setIsTokenRevealed, clearBlockers };
}

function useLeaveGuard(
  setSection: (section: SettingsSectionId) => void,
  onOpenChange: (open: boolean) => void,
) {
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(
    null,
  );
  const blockers = useLeaveBlockers();
  const { leaveBlocker } = blockers;

  const perform = (leave: LeaveRequest) => {
    if (leave.kind === "section") setSection(leave.section);
    else onOpenChange(false);
  };

  const request = (leave: LeaveRequest) => {
    if (leaveBlocker === null) {
      perform(leave);
      return;
    }
    setPendingAction({ ...leave, blocker: leaveBlocker });
  };

  const discard = () => {
    blockers.clearBlockers();
    setPendingAction(null);
    if (pendingAction !== null) perform(pendingAction);
  };

  const cancel = () => setPendingAction(null);

  return {
    ...blockers,
    blocker: pendingAction === null ? null : pendingAction.blocker,
    request,
    discard,
    cancel,
  };
}

function useSettingsNavigation(
  initialSection: SettingsSectionId,
  onOpenChange: (open: boolean) => void,
) {
  const activeNavRef = useRef<HTMLButtonElement>(null);
  const [section, setSection] = useState(initialSection);

  const guard = useLeaveGuard(setSection, onOpenChange);

  const handleSelectSection = (nextSection: SettingsSectionId) => {
    if (nextSection === section) return;
    guard.request({ kind: "section", section: nextSection });
  };

  const handleRequestClose = () => guard.request({ kind: "close" });

  return {
    section,
    activeNavRef,
    guard,
    handleSelectSection,
    handleRequestClose,
  };
}

function useDismissHandlers(
  activeNavRef: RefObject<HTMLButtonElement | null>,
  leaveBlocker: LeaveBlocker | null,
  requestClose: () => void,
) {
  const interceptDismiss = (event: Event) => {
    if (leaveBlocker === null) return;
    event.preventDefault();
    requestClose();
  };

  const onOpenAutoFocus = (event: Event) => {
    event.preventDefault();
    activeNavRef.current?.focus();
  };

  return {
    onOpenAutoFocus,
    onEscapeKeyDown: interceptDismiss,
    onPointerDownOutside: interceptDismiss,
  };
}

interface SettingsNavProps {
  readonly section: SettingsSectionId;
  readonly activeNavRef: RefObject<HTMLButtonElement | null>;
  readonly onSelect: (section: SettingsSectionId) => void;
}

function SettingsNav({ section, activeNavRef, onSelect }: SettingsNavProps) {
  const t = useTranslations("settings");
  return (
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
            {group.items.map((item) => (
              <SettingsNavButton
                key={item.id}
                item={item}
                isActive={item.id === section}
                activeNavRef={activeNavRef}
                onSelect={onSelect}
              />
            ))}
          </div>
        ))}
      </div>
    </nav>
  );
}

interface SettingsNavButtonProps {
  readonly item: SectionItem;
  readonly isActive: boolean;
  readonly activeNavRef: RefObject<HTMLButtonElement | null>;
  readonly onSelect: (section: SettingsSectionId) => void;
}

function SettingsNavButton({
  item,
  isActive,
  activeNavRef,
  onSelect,
}: SettingsNavButtonProps) {
  const t = useTranslations("settings");
  return (
    <Button
      ref={isActive ? activeNavRef : undefined}
      type="button"
      variant="ghost"
      size="sm"
      aria-current={isActive ? "page" : undefined}
      onClick={() => onSelect(item.id)}
      className={cn(
        "justify-start gap-2 text-xs focus-visible:ring-2 focus-visible:ring-brand/60",
        isActive && "bg-selected text-text hover:bg-selected",
      )}
    >
      <item.icon aria-hidden="true" className="size-3.5" />
      {t(`sections.${item.id}`)}
    </Button>
  );
}

interface SettingsPanelProps {
  readonly section: SettingsSectionId;
  readonly onProfileDirtyChange: (isDirty: boolean) => void;
  readonly onTokenRevealChange: (isRevealed: boolean) => void;
  readonly onNavigate: (section: SettingsSectionId) => void;
  readonly onClose: () => void;
}

function SettingsPanel({
  section,
  onProfileDirtyChange,
  onTokenRevealChange,
  onNavigate,
  onClose,
}: SettingsPanelProps) {
  const t = useTranslations("settings");
  return (
    <div className="relative flex min-h-0 flex-col">
      <SettingsSectionView
        key={section}
        section={section}
        onProfileDirtyChange={onProfileDirtyChange}
        onTokenRevealChange={onTokenRevealChange}
        onNavigate={onNavigate}
      />
      <IconButton
        aria-label={t("close")}
        className="absolute top-3 right-3"
        onClick={onClose}
      >
        <X aria-hidden="true" />
      </IconButton>
    </div>
  );
}

interface LeaveDialogProps {
  readonly blocker: LeaveBlocker | null;
  readonly onCancel: () => void;
  readonly onDiscard: () => void;
}

function LeaveDialog({ blocker, onCancel, onDiscard }: LeaveDialogProps) {
  const t = useTranslations("settings");

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) onCancel();
  };

  return (
    <AlertDialog open={blocker !== null} onOpenChange={handleOpenChange}>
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
              onClick={onDiscard}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {t(`leave.${blocker}.confirm`)}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      )}
    </AlertDialog>
  );
}

function SettingsContent({
  initialSection,
  onOpenChange,
  onCloseAutoFocus,
}: SettingsContentProps) {
  const nav = useSettingsNavigation(initialSection, onOpenChange);
  const dismiss = useDismissHandlers(
    nav.activeNavRef,
    nav.guard.leaveBlocker,
    nav.handleRequestClose,
  );
  const { guard } = nav;

  return (
    <>
      <DialogContent
        {...dismiss}
        onCloseAutoFocus={onCloseAutoFocus}
        className="h-[min(620px,calc(100vh-4rem))] w-[calc(100vw-2rem)] max-w-[820px] grid-rows-[auto_minmax(0,1fr)] gap-0 overflow-hidden p-0 sm:grid-cols-[208px_minmax(0,1fr)] sm:grid-rows-1"
      >
        <SettingsNav
          section={nav.section}
          activeNavRef={nav.activeNavRef}
          onSelect={nav.handleSelectSection}
        />
        <SettingsPanel
          section={nav.section}
          onProfileDirtyChange={guard.setIsProfileDirty}
          onTokenRevealChange={guard.setIsTokenRevealed}
          onNavigate={nav.handleSelectSection}
          onClose={nav.handleRequestClose}
        />
      </DialogContent>
      <LeaveDialog
        blocker={guard.blocker}
        onCancel={guard.cancel}
        onDiscard={guard.discard}
      />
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
