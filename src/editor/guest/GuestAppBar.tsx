import { Home, Plus, Share2 } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { buildGuestAuthHref } from "@/utils/organizationRoutes";
import { AppBarLink } from "../app-bar/AppBarLink";
import { useAccountGate } from "../hooks/useAccountGate";
import { GuestSettingsMenu } from "./GuestSettingsMenu";
import { GuestStorageStatus } from "./GuestStorageStatus";
import type { GuestStorageStatus as StorageStatus } from "./useGuestProject";

interface GuestAppBarProps {
  readonly name: string;
  readonly status: StorageStatus;
}

export function GuestAppBar({ name, status }: GuestAppBarProps) {
  const t = useTranslations("editor.guest");
  const { requestAccount } = useAccountGate();

  const handleShare = () => requestAccount("share");
  const handleNewProject = () => requestAccount("newProject");

  return (
    <header className="flex h-10 shrink-0 items-center gap-2 border-b border-edge bg-panel px-2">
      <AppBarLink href="/" label={t("appBar.home")}>
        <Home />
      </AppBarLink>
      <span title={name} className="min-w-0 truncate text-xs text-text">
        {name}
      </span>
      <IconButton aria-label={t("appBar.share")} onClick={handleShare}>
        <Share2 />
      </IconButton>
      <IconButton
        aria-label={t("appBar.newProject")}
        onClick={handleNewProject}
      >
        <Plus />
      </IconButton>
      <div className="ml-auto flex shrink-0 items-center gap-2">
        <GuestStorageStatus status={status} />
        <Button size="sm" asChild>
          <Link href={buildGuestAuthHref("signup", "save")}>
            {t("storage.signUp")}
          </Link>
        </Button>
        <Button variant="ghost" size="sm" asChild>
          <Link href={buildGuestAuthHref("login", "save")}>
            {t("storage.logIn")}
          </Link>
        </Button>
        <GuestSettingsMenu />
      </div>
    </header>
  );
}
