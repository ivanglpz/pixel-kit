import type { Route } from "next";
import { InlineRenameInput } from "@/components/InlineRenameInput";
import { usePastDateFormat } from "@/hooks/usePastDateFormat";
import Link from "next/link";
import { ProjectPreview } from "./ProjectPreview";

const MIDDLE_BUTTON = 1;
const CARD_CLASS =
  "flex flex-col overflow-hidden rounded-xl border border-edge bg-panel outline-none transition-[border-color,box-shadow] duration-150 hover:border-line-muted hover:shadow-sm focus-visible:ring-2 focus-visible:ring-brand/60 motion-reduce:transition-none";

interface ProjectCardFrameProps {
  readonly href: Route;
  readonly isShallow: boolean;
  readonly previewUrl: string;
  readonly name: string;
  readonly displayName: string;
  readonly nameLabel: string;
  readonly updatedAt: string;
  readonly now: Date;
  readonly isRenaming: boolean;
  readonly onRename: (name: string) => void;
  readonly onEndRename: () => void;
  readonly onOpen: (() => void) | null;
}

interface CardTitleProps {
  readonly name: string;
  readonly displayName: string;
  readonly nameLabel: string;
  readonly isRenaming: boolean;
  readonly onRename: (name: string) => void;
  readonly onEndRename: () => void;
}

function CardTitle({
  name,
  displayName,
  nameLabel,
  isRenaming,
  onRename,
  onEndRename,
}: CardTitleProps) {
  if (isRenaming) {
    return (
      <InlineRenameInput
        label={name}
        ariaLabel={nameLabel}
        onCommit={onRename}
        onClose={onEndRename}
        variant="underline"
      />
    );
  }
  return (
    <p title={displayName} className="truncate text-xs font-semibold text-text">
      {displayName}
    </p>
  );
}

interface CardContentProps {
  readonly previewUrl: string;
  readonly name: string;
  readonly displayName: string;
  readonly nameLabel: string;
  readonly edited: { readonly title: string; readonly label: string };
  readonly isRenaming: boolean;
  readonly onRename: (name: string) => void;
  readonly onEndRename: () => void;
}

function CardContent({
  previewUrl,
  name,
  displayName,
  nameLabel,
  edited,
  isRenaming,
  onRename,
  onEndRename,
}: CardContentProps) {
  return (
    <>
      <div className="relative flex aspect-[16/10] items-center justify-center overflow-hidden bg-field">
        <ProjectPreview
          previewUrl={previewUrl}
          imageClassName="absolute inset-0 size-full object-cover"
          iconClassName="size-8"
        />
      </div>
      <div className="flex flex-col gap-0.5 p-3">
        <CardTitle
          name={name}
          displayName={displayName}
          nameLabel={nameLabel}
          isRenaming={isRenaming}
          onRename={onRename}
          onEndRename={onEndRename}
        />
        <p
          title={edited.title}
          className="truncate text-2xs text-subtle tabular-nums"
        >
          {edited.label}
        </p>
      </div>
    </>
  );
}

interface CardLinkProps {
  readonly href: Route;
  readonly isShallow: boolean;
  readonly onOpen: (() => void) | null;
  readonly children: React.ReactNode;
}

function CardLink({ href, isShallow, onOpen, children }: CardLinkProps) {
  const handleClick = () => onOpen?.();

  const handleAuxClick = (event: React.MouseEvent) => {
    if (event.button === MIDDLE_BUTTON) onOpen?.();
  };

  return (
    <Link
      href={href}
      shallow={isShallow}
      draggable={false}
      onClick={handleClick}
      onAuxClick={handleAuxClick}
      className={CARD_CLASS}
    >
      {children}
    </Link>
  );
}

export function ProjectCardFrame({
  href,
  isShallow,
  previewUrl,
  name,
  displayName,
  nameLabel,
  updatedAt,
  now,
  isRenaming,
  onRename,
  onEndRename,
  onOpen,
}: ProjectCardFrameProps) {
  const { formatEditedAt } = usePastDateFormat();

  const edited = formatEditedAt(updatedAt, now);

  const content = (
    <CardContent
      previewUrl={previewUrl}
      name={name}
      displayName={displayName}
      nameLabel={nameLabel}
      edited={edited}
      isRenaming={isRenaming}
      onRename={onRename}
      onEndRename={onEndRename}
    />
  );

  if (isRenaming) return <div className={CARD_CLASS}>{content}</div>;

  return (
    <CardLink href={href} isShallow={isShallow} onOpen={onOpen}>
      {content}
    </CardLink>
  );
}
