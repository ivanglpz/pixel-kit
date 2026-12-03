import { IconButton } from "@/components/ui/icon-button";
import { Reorder } from "framer-motion";
import { Plus } from "lucide-react";
import { useState } from "react";
import { v4 as uuidv4 } from "uuid";
import { selectPages } from "../../bridge/selectors";
import type { PageState } from "../../core/document";
import { useCoreSelector } from "../../bridge/useCoreSelector";
import { useDispatch } from "../../bridge/useDispatch";
import { DEFAULT_PAGE_COLOR } from "../../bridge/pure-core";
import { useReorderDraft } from "../../hooks/useReorderDraft";
import { SidebarSectionHeader } from "../primitives/SidebarSectionHeader";
import { PageRow } from "./PageRow";
import { useTranslations } from "next-intl";

function pinnedFirst(pages: readonly PageState[]): readonly PageState[] {
  return [
    ...pages.filter((page) => page.role === "components"),
    ...pages.filter((page) => page.role !== "components"),
  ];
}

interface PageListProps {
  readonly pages: readonly PageState[];
  readonly renamingPageId: string | null;
  readonly onStartRename: (pageId: string) => void;
  readonly onEndRename: () => void;
}

export function PagesPanel() {
  const t = useTranslations("editor.pages");
  const [renamingPageId, setRenamingPageId] = useState<string | null>(null);
  const pages = useCoreSelector("doc", selectPages);

  return (
    <section
      aria-label={t("title")}
      className="flex max-h-[40%] min-h-24 flex-none flex-col border-b border-edge"
    >
      <SidebarSectionHeader
        title={t("title")}
        actions={
          <NewPageButton
            pageCount={pages.length}
            onCreated={setRenamingPageId}
          />
        }
      />
      <PageList
        pages={pages}
        renamingPageId={renamingPageId}
        onStartRename={setRenamingPageId}
        onEndRename={() => setRenamingPageId(null)}
      />
    </section>
  );
}

function NewPageButton({
  pageCount,
  onCreated,
}: {
  readonly pageCount: number;
  readonly onCreated: (pageId: string) => void;
}) {
  const t = useTranslations("editor.pages");
  const dispatch = useDispatch();

  const handleAddPage = () => {
    const pageId = uuidv4();
    dispatch({
      kind: "addPage",
      pageId,
      name: `Page ${pageCount + 1}`,
      color: DEFAULT_PAGE_COLOR,
    });
    onCreated(pageId);
  };

  return (
    <IconButton
      aria-label={t("newPage")}
      className="size-6"
      onClick={handleAddPage}
    >
      <Plus />
    </IconButton>
  );
}

function PageList({
  pages,
  renamingPageId,
  onStartRename,
  onEndRename,
}: PageListProps) {
  const dispatch = useDispatch();
  const reorder = useReorderDraft(
    pinnedFirst(pages).map((page) => page.id),
    (moved) =>
      dispatch({ kind: "reorderPage", pageId: moved.id, index: moved.index }),
  );

  return (
    <Reorder.Group
      axis="y"
      values={[...reorder.orderedIds]}
      onReorder={reorder.handleReorder}
      className="m-0 flex min-h-0 flex-1 list-none flex-col gap-px overflow-x-hidden overflow-y-auto px-2 pb-2"
    >
      {reorder.orderedIds.map((pageId) => (
        <PageRow
          key={pageId}
          pageId={pageId}
          isRenaming={renamingPageId === pageId}
          canDelete={pages.length > 1}
          onStartRename={onStartRename}
          onEndRename={onEndRename}
          onDragEnd={reorder.handleDragEnd}
        />
      ))}
    </Reorder.Group>
  );
}
