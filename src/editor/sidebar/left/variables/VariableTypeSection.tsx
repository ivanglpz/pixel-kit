import { ChevronDown, ChevronRight, Plus } from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";
import {
  splitVariableName,
  type VariableTypeGroup,
} from "../../../utils/variables";
import { VariableRow, type VariableRowContext } from "./VariableRow";
import { useTranslations } from "next-intl";

interface VariableTypeSectionProps {
  readonly group: VariableTypeGroup;
  readonly collapsed: readonly string[];
  readonly context: VariableRowContext;
  readonly onToggle: (key: string) => void;
  readonly onCreate: () => void;
}

const FOLDER_KEY_SEPARATOR = ":";

function folderKey(group: VariableTypeGroup, folder: string): string {
  return `${group.type}${FOLDER_KEY_SEPARATOR}${folder}`;
}

export function VariableTypeSection({
  group,
  collapsed,
  context,
  onToggle,
  onCreate,
}: VariableTypeSectionProps) {
  const t = useTranslations("editor.variables");
  const label = t(`types.${group.type}`);
  const isOpen = !collapsed.includes(group.type);

  return (
    <section aria-label={label} className="flex flex-col">
      <div className="flex h-8 shrink-0 items-center justify-between pr-2 pl-1">
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={() => onToggle(group.type)}
          className="flex h-6 items-center gap-1 rounded-md px-2 text-2xs font-medium text-subtle outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-brand/60"
        >
          {isOpen ? (
            <ChevronDown aria-hidden="true" className="size-3" />
          ) : (
            <ChevronRight aria-hidden="true" className="size-3" />
          )}
          {label}
          <span className="text-faint tabular-nums">{group.count}</span>
        </button>
        {context.canEdit ? (
          <IconButton
            aria-label={t(`newOfType.${group.type}`)}
            size="icon-xs"
            onClick={onCreate}
          >
            <Plus aria-hidden="true" />
          </IconButton>
        ) : null}
      </div>
      {isOpen ? (
        <ul
          aria-label={t(`listOfType.${group.type}`)}
          className="flex flex-col px-1"
        >
          {group.folders.map((folder) => {
            const key = folderKey(group, folder.folder);
            const isFolderOpen = !collapsed.includes(key);
            return (
              <li key={key}>
                <button
                  type="button"
                  aria-expanded={isFolderOpen}
                  title={folder.folder}
                  onClick={() => onToggle(key)}
                  className="flex h-6 w-full min-w-0 items-center gap-1 rounded-md px-3 text-left text-2xs text-subtle outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-brand/60"
                >
                  {isFolderOpen ? (
                    <ChevronDown
                      aria-hidden="true"
                      className="size-3 shrink-0"
                    />
                  ) : (
                    <ChevronRight
                      aria-hidden="true"
                      className="size-3 shrink-0"
                    />
                  )}
                  <span className="truncate">{folder.folder}</span>
                </button>
                {isFolderOpen ? (
                  <ul aria-label={folder.folder} className="flex flex-col">
                    {folder.variables.map((variable) => (
                      <VariableRow
                        key={variable.id}
                        variable={variable}
                        leaf={splitVariableName(variable.name).leaf}
                        isNested
                        context={context}
                      />
                    ))}
                  </ul>
                ) : null}
              </li>
            );
          })}
          {group.loose.map((variable) => (
            <VariableRow
              key={variable.id}
              variable={variable}
              leaf={variable.name}
              isNested={false}
              context={context}
            />
          ))}
        </ul>
      ) : null}
    </section>
  );
}
