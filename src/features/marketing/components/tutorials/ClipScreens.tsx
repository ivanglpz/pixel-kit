import {
  centeredAt,
  ClipLayers,
  rectStyle,
  type ClipWorldProps,
} from "@/features/marketing/components/tutorials/ClipCanvas";
import {
  ClipAppBar,
  ClipToast,
} from "@/features/marketing/components/tutorials/ClipEditor";
import { cn } from "@/lib/utils";
import { UI } from "@/features/marketing/utils/clip-world";
import { Check, Copy, KeyRound } from "lucide-react";
import { useTranslations } from "next-intl";

const NAV = [
  { kind: "group", id: "account", y: 14 },
  { kind: "section", id: "profile", y: 20 },
  { kind: "section", id: "connections", y: 25.5 },
  { kind: "group", id: "preferences", y: 33 },
  { kind: "section", id: "appearance", y: 39 },
  { kind: "section", id: "shortcuts", y: 44.5 },
  { kind: "group", id: "integrations", y: 52 },
  { kind: "section", id: "tokens", y: UI.settingsTokens.y },
] as const;

const CARET = "inline-block h-[1em] w-[0.08em] animate-pulse bg-brand";

function SettingsNav({ world }: ClipWorldProps) {
  const t = useTranslations("settings");

  return (
    <>
      <div className="absolute top-[8%] bottom-0 left-0 w-[25%] border-r border-edge bg-panel" />
      {NAV.map((item) =>
        item.kind === "group" ? (
          <span
            key={item.id}
            className="absolute flex items-center text-2xs font-medium text-muted-foreground uppercase"
            style={rectStyle({ x: 2.5, y: item.y - 2, w: 20, h: 4 })}
          >
            {t(`groups.${item.id}`)}
          </span>
        ) : (
          <span
            key={item.id}
            className={cn(
              "absolute flex items-center rounded-[0.35em] px-[0.6em]",
              world.settingsSection === item.id
                ? "bg-muted font-medium text-foreground"
                : "text-muted-foreground",
            )}
            style={centeredAt({ x: 12.5, y: item.y }, 21, 5)}
          >
            {t(`sections.${item.id}`)}
          </span>
        ),
      )}
    </>
  );
}

function TokenNameField({ world }: ClipWorldProps) {
  const t = useTranslations("settings.tokens");

  return (
    <span
      className={cn(
        "absolute flex items-center rounded-[0.35em] border bg-card px-[0.6em]",
        world.focus === "token" ? "border-brand" : "border-edge",
      )}
      style={centeredAt(UI.tokenName, 34, 6)}
    >
      {world.tokenName === "" ? (
        <span className="truncate text-muted-foreground">
          {t("namePlaceholder")}
        </span>
      ) : (
        <span className="text-foreground">{world.tokenName}</span>
      )}
      {world.focus === "token" && <span className={CARET} />}
    </span>
  );
}

interface TokenRevealProps {
  readonly token: string;
  readonly isCopied: boolean;
}

function TokenReveal({ token, isCopied }: TokenRevealProps) {
  const t = useTranslations("settings.tokens");

  return (
    <>
      <span
        className="absolute text-muted-foreground"
        style={rectStyle({ x: 29, y: 42, w: 60, h: 4 })}
      >
        {t("copyNow")}
      </span>
      <span
        className="absolute flex items-center truncate rounded-[0.35em] border border-edge bg-muted px-[0.6em] font-mono text-foreground"
        style={rectStyle({ x: 29, y: 49, w: 47, h: 6 })}
      >
        {token}
      </span>
      <span
        className={cn(
          "absolute flex items-center justify-center gap-[0.4em] rounded-[0.35em] border font-medium",
          isCopied
            ? "border-brand text-brand"
            : "border-edge bg-card text-foreground",
        )}
        style={centeredAt(UI.copyToken, 14, 6)}
      >
        {isCopied ? (
          <Check className="size-[1em]" aria-hidden="true" />
        ) : (
          <Copy className="size-[1em]" aria-hidden="true" />
        )}
        {isCopied ? t("copied") : t("copy")}
      </span>
    </>
  );
}

function TokensSection({ world }: ClipWorldProps) {
  const t = useTranslations("settings.tokens");

  return (
    <>
      <span
        className="absolute font-semibold text-foreground"
        style={rectStyle({ x: 29, y: 13, w: 60, h: 5 })}
      >
        {t("title")}
      </span>
      <span
        className="absolute text-muted-foreground"
        style={rectStyle({ x: 29, y: 19, w: 60, h: 6 })}
      >
        {t("nameLabel")}
      </span>
      <TokenNameField world={world} />
      <span
        className="absolute flex items-center justify-center gap-[0.4em] rounded-[0.35em] bg-brand font-medium text-on-brand"
        style={centeredAt(UI.createToken, 14, 6)}
      >
        <KeyRound className="size-[1em]" aria-hidden="true" />
        {t("create")}
      </span>
      {world.token !== null && (
        <TokenReveal token={world.token} isCopied={world.copied === "token"} />
      )}
    </>
  );
}

function ProfileSection() {
  const t = useTranslations("settings.profile");

  return (
    <>
      <span
        className="absolute font-semibold text-foreground"
        style={rectStyle({ x: 29, y: 13, w: 60, h: 5 })}
      >
        {t("title")}
      </span>
      <span
        className="absolute text-muted-foreground"
        style={rectStyle({ x: 29, y: 19, w: 60, h: 6 })}
      >
        {t("description")}
      </span>
      <span
        className="absolute rounded-full bg-brand-soft"
        style={rectStyle({ x: 29, y: 29, w: 7, h: 11.2 })}
      />
      <span
        className="absolute rounded-[0.35em] border border-edge bg-card"
        style={rectStyle({ x: 29, y: 45, w: 34, h: 6 })}
      />
    </>
  );
}

export function ClipSettings({ world }: ClipWorldProps) {
  return (
    <>
      <div className="absolute inset-0 bg-card" />
      <ClipAppBar world={world} />
      <SettingsNav world={world} />
      {world.settingsSection === "tokens" ? (
        <TokensSection world={world} />
      ) : (
        <ProfileSection />
      )}
    </>
  );
}

export function ClipPublic({ world }: ClipWorldProps) {
  const t = useTranslations("docs.clips.stage");

  return (
    <>
      <div className="absolute inset-0 bg-muted" />
      <div className="absolute inset-x-0 top-0 flex h-[8%] items-center gap-[0.6em] border-b border-edge bg-panel px-[1.2%]">
        <span className="size-[1.4em] rounded-[0.35em] bg-brand" />
        <span className="font-medium text-foreground">{t("project")}</span>
        <span className="rounded-full bg-muted px-[0.6em] text-muted-foreground">
          {t("publicDesign")}
        </span>
      </div>
      <span
        className="absolute flex items-center justify-center rounded-[0.35em] bg-brand font-medium text-on-brand"
        style={centeredAt(UI.remix, 13, 5)}
      >
        {t("remix")}
      </span>
      <ClipLayers world={world} />
      <ClipToast world={world} />
    </>
  );
}
