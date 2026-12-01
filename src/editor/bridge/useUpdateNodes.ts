import { planPropsEdit } from "../core/components/plan-props-edit";
import { getCurrentPage } from "../core/document";
import type { EditorCore } from "../core/session";
import { planRotateTo } from "../core/interaction/transform";
import type { NodeProps } from "../core/types";
import { useCore } from "./CoreContext";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

function applyProps(
  core: EditorCore,
  nodeIds: readonly string[],
  props: Partial<NodeProps>,
  onRejected: () => void,
): void {
  const { currentPageId } = core.getSnapshot().doc;
  if (currentPageId === null || nodeIds.length === 0) return;
  const plan = planPropsEdit(currentPageId, nodeIds, props);
  if (plan.kind === "rejected") {
    onRejected();
    return;
  }
  if (plan.commands.length > 0) core.transaction(plan.commands);
}

export function useUpdateNode(
  nodeId: string,
): (props: Partial<NodeProps>) => void {
  const core = useCore();
  const t = useTranslations("editor.components.instance");

  return (props) =>
    applyProps(core, [nodeId], props, () => toast.info(t("notOverridable")));
}

export function useUpdateSelected(): (props: Partial<NodeProps>) => void {
  const core = useCore();
  const t = useTranslations("editor.components.instance");

  return (props) =>
    applyProps(core, core.getSnapshot().selectedIds, props, () =>
      toast.info(t("notOverridable")),
    );
}

export function useRotateSelected(): (degrees: number) => void {
  const core = useCore();

  return (degrees) => {
    const { doc, selectedIds } = core.getSnapshot();
    const page = getCurrentPage(doc);
    if (page === null) return;
    const commands = planRotateTo(page, selectedIds, degrees);
    if (commands.length > 0) core.transaction(commands);
  };
}
