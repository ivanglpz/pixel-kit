import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { IconButton } from "@/components/ui/icon-button";
import { iconsWithTools } from "@/editor/toolbar/tool-icons";
import {
  ArrowUpRight,
  CircleAlert,
  Diamond,
  MoreHorizontal,
  Plus,
  RotateCcw,
  Undo2,
  Unlink,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import {
  useComponentPanel,
  type ComponentPanel,
  type InstanceChange,
} from "../../../bridge/component-panel";
import { useComponentActions } from "../../../bridge/useComponentActions";
import { useCoreActions } from "../../../bridge/useCoreActions";
import { DETACH_INSTANCE_SHORTCUT_LABEL } from "../../../constants/shortcuts";
import { PropertySection } from "../../primitives/PropertySection";
import { SelectInput } from "../../primitives/SelectInput";
import { ComponentPicker } from "../fields/ComponentPicker";

const VISIBLE_CHANGES = 6;

type PanelOf<Kind extends ComponentPanel["kind"]> = Extract<
  ComponentPanel,
  { kind: Kind }
>;

export function ComponentSection() {
  const panel = useComponentPanel();

  if (panel.kind === "instance") return <InstancePanel panel={panel} />;
  if (panel.kind === "broken") return <BrokenInstancePanel panel={panel} />;
  if (panel.kind === "instance-child")
    return <InstanceChildPanel panel={panel} />;
  if (panel.kind === "component") return <MainComponentPanel panel={panel} />;
  return null;
}

type InstanceVariant = PanelOf<"instance">["variants"][number];

function variantOptions(variant: InstanceVariant, removedLabel: string) {
  const missing = variant.isMissing
    ? [
        {
          id: `missing-${variant.value}`,
          label: removedLabel,
          value: variant.value,
        },
      ]
    : [];
  return [
    ...missing,
    ...variant.values.map((value) => ({ id: value, label: value, value })),
  ];
}

function InstancePanel({ panel }: { readonly panel: PanelOf<"instance"> }) {
  const t = useTranslations("editor.components.instance");

  return (
    <PropertySection
      title={t("title")}
      actions={<InstanceActions panel={panel} />}
    >
      <InstanceComponentRow panel={panel} />
      {panel.variants.map((variant) => (
        <InstanceVariantRow
          key={variant.property}
          instanceId={panel.instanceId}
          variant={variant}
        />
      ))}
      {panel.changes.length > 0 ? <InstanceChanges panel={panel} /> : null}
    </PropertySection>
  );
}

function InstanceActions({ panel }: { readonly panel: PanelOf<"instance"> }) {
  const t = useTranslations("editor.components.instance");
  const actions = useComponentActions();

  return (
    <>
      {panel.changes.length > 0 ? (
        <IconButton
          aria-label={t("resetAll")}
          className="size-6"
          onClick={() => actions.resetOverrides(panel.instanceId, null)}
        >
          <RotateCcw aria-hidden="true" />
        </IconButton>
      ) : null}
      <InstanceMenu instanceId={panel.instanceId} />
    </>
  );
}

function InstanceMenu({ instanceId }: { readonly instanceId: string }) {
  const t = useTranslations("editor.components.instance");
  const actions = useComponentActions();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <IconButton aria-label={t("moreActions")} className="size-6">
          <MoreHorizontal aria-hidden="true" />
        </IconButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuItem
          className="text-xs"
          onClick={() => actions.detach(instanceId)}
        >
          <Unlink size={14} />
          {t("detach")}
          <DropdownMenuShortcut>
            {DETACH_INSTANCE_SHORTCUT_LABEL}
          </DropdownMenuShortcut>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function InstanceComponentRow({
  panel,
}: {
  readonly panel: PanelOf<"instance">;
}) {
  const t = useTranslations("editor.components.instance");
  const actions = useComponentActions();

  return (
    <div className="flex items-center gap-1">
      <div className="min-w-0 flex-1">
        <ComponentPicker
          label={t("component")}
          currentName={panel.componentName}
          onPick={(componentId) => actions.swap(panel.instanceId, componentId)}
        />
      </div>
      <IconButton
        aria-label={t("goTo")}
        className="size-7"
        onClick={() => actions.goTo(panel.componentId)}
      >
        <ArrowUpRight aria-hidden="true" />
      </IconButton>
    </div>
  );
}

function InstanceVariantRow({
  instanceId,
  variant,
}: {
  readonly instanceId: string;
  readonly variant: InstanceVariant;
}) {
  const t = useTranslations("editor.components.instance");
  const actions = useComponentActions();

  return (
    <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-center gap-2">
      <span className="truncate text-2xs text-subtle" title={variant.property}>
        {variant.property}
      </span>
      <SelectInput
        aria-label={variant.property}
        value={variant.value}
        disabled={false}
        options={variantOptions(
          variant,
          t("removedVariant", { value: variant.value }),
        )}
        onChange={(value) =>
          actions.setVariant(instanceId, { property: variant.property, value })
        }
      />
    </div>
  );
}

function InstanceChanges({ panel }: { readonly panel: PanelOf<"instance"> }) {
  const t = useTranslations("editor.components.instance");
  const [showAll, setShowAll] = useState(false);

  const visibleChanges = showAll
    ? panel.changes
    : panel.changes.slice(0, VISIBLE_CHANGES);
  const hiddenCount = panel.changes.length - visibleChanges.length;

  return (
    <div className="flex flex-col gap-0.5">
      <h4 className="text-2xs font-medium text-subtle">
        {t("changes", { count: panel.changes.length })}
      </h4>
      <ul className="m-0 flex list-none flex-col gap-px p-0">
        {visibleChanges.map((change) => (
          <InstanceChangeRow
            key={change.key}
            instanceId={panel.instanceId}
            change={change}
          />
        ))}
      </ul>
      {hiddenCount > 0 ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="justify-start text-xs"
          onClick={() => setShowAll(true)}
        >
          {t("showMore", { count: hiddenCount })}
        </Button>
      ) : null}
    </div>
  );
}

function InstanceChangeRow({
  instanceId,
  change,
}: {
  readonly instanceId: string;
  readonly change: InstanceChange;
}) {
  const t = useTranslations("editor.components.instance");
  const tProps = useTranslations("editor.components.props");
  const actions = useComponentActions();
  const { select } = useCoreActions();
  const propLabel = tProps(change.prop);
  const rowLabel = `${change.layerName} · ${propLabel}`;

  return (
    <li className="group flex h-7 items-center gap-1 rounded-md hover:bg-field-hover">
      <button
        type="button"
        title={rowLabel}
        onClick={() => select([change.layerId])}
        className="flex h-full min-w-0 flex-1 items-center gap-1.5 rounded-md px-1.5 text-left text-xs text-text outline-none focus-visible:ring-2 focus-visible:ring-brand/60 [&_svg]:size-3.5 [&_svg]:shrink-0 [&_svg]:text-subtle"
      >
        {iconsWithTools[change.layerKind]}
        <span className="min-w-0 flex-1 truncate">{rowLabel}</span>
      </button>
      <IconButton
        aria-label={t("resetOne", { layer: change.layerName, prop: propLabel })}
        className="size-6"
        onClick={() =>
          actions.resetOverrides(instanceId, [
            { path: change.path, prop: change.prop },
          ])
        }
      >
        <RotateCcw aria-hidden="true" />
      </IconButton>
    </li>
  );
}

function BrokenInstancePanel({ panel }: { readonly panel: PanelOf<"broken"> }) {
  const t = useTranslations("editor.components.instance");

  return (
    <PropertySection title={t("title")}>
      <p className="flex items-center gap-1.5 text-xs text-subtle">
        <CircleAlert
          aria-hidden="true"
          size={14}
          className="shrink-0 text-destructive"
        />
        {t("missing")}
      </p>
      <BrokenInstanceActions panel={panel} />
    </PropertySection>
  );
}

function BrokenInstanceActions({
  panel,
}: {
  readonly panel: PanelOf<"broken">;
}) {
  const t = useTranslations("editor.components.instance");
  const actions = useComponentActions();
  const { componentId } = panel;

  return (
    <div className="flex flex-wrap gap-2">
      {componentId === null ? null : (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="text-xs"
          onClick={() => actions.restore(componentId)}
        >
          <Undo2 aria-hidden="true" />
          {t("restore")}
        </Button>
      )}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="text-xs"
        onClick={() => actions.detach(panel.instanceId)}
      >
        <Unlink aria-hidden="true" />
        {t("detachShort")}
      </Button>
    </div>
  );
}

function InstanceChildPanel({
  panel,
}: {
  readonly panel: PanelOf<"instance-child">;
}) {
  const t = useTranslations("editor.components.instance");
  const actions = useComponentActions();
  const { select } = useCoreActions();

  return (
    <PropertySection title={t("title")}>
      <p className="flex min-w-0 items-center gap-1.5 text-xs text-subtle">
        <span className="shrink-0">{t("partOf")}</span>
        <button
          type="button"
          title={panel.instanceName}
          onClick={() => select([panel.instanceId])}
          className="flex min-w-0 items-center gap-1 rounded-sm text-brand outline-none hover:underline focus-visible:ring-2 focus-visible:ring-brand/60"
        >
          <Diamond aria-hidden="true" size={12} className="shrink-0" />
          <span className="truncate">{panel.instanceName}</span>
        </button>
      </p>
      {panel.overrideCount > 0 ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="justify-start text-xs"
          onClick={() => actions.resetLayer(panel.nodeId)}
        >
          <RotateCcw aria-hidden="true" />
          {t("resetLayer")}
        </Button>
      ) : null}
    </PropertySection>
  );
}

type ComponentVariant = PanelOf<"component">["variants"][number];

function MainComponentPanel({
  panel,
}: {
  readonly panel: PanelOf<"component">;
}) {
  const t = useTranslations("editor.components.component");

  return (
    <PropertySection title={t("title")}>
      <p className="truncate text-xs font-medium text-text" title={panel.name}>
        {panel.name}
      </p>
      <MainComponentUsage panel={panel} />
      <MainComponentVariantsHeader componentId={panel.componentId} />
      {panel.variants.map((variant) => (
        <MainComponentVariantRow key={variant.property} variant={variant} />
      ))}
    </PropertySection>
  );
}

function MainComponentUsage({
  panel,
}: {
  readonly panel: PanelOf<"component">;
}) {
  const t = useTranslations("editor.components.component");
  const tComponents = useTranslations("editor.components");
  const actions = useComponentActions();

  return (
    <div className="flex items-center justify-between gap-2">
      <span className="truncate text-2xs text-subtle tabular-nums">
        {tComponents("usage", {
          instances: panel.instances,
          pages: panel.pages,
        })}
      </span>
      {panel.instances > 0 ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-6 text-xs"
          onClick={() => actions.selectInstances(panel.componentId)}
        >
          {t("selectInstances")}
        </Button>
      ) : null}
    </div>
  );
}

function MainComponentVariantsHeader({
  componentId,
}: {
  readonly componentId: string;
}) {
  const t = useTranslations("editor.components.component");
  const tComponents = useTranslations("editor.components");
  const actions = useComponentActions();

  const handleAddVariant = () =>
    actions.addVariant(componentId, {
      property: tComponents("variantProperty"),
      first: tComponents("variantDefault"),
      next: (position) => tComponents("variantValue", { position }),
    });

  return (
    <div className="flex items-center justify-between">
      <h4 className="text-2xs font-medium text-subtle">{t("variants")}</h4>
      <IconButton
        aria-label={t("addVariant")}
        className="size-6"
        onClick={handleAddVariant}
      >
        <Plus aria-hidden="true" />
      </IconButton>
    </div>
  );
}

function MainComponentVariantRow({
  variant,
}: {
  readonly variant: ComponentVariant;
}) {
  return (
    <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-start gap-2">
      <span className="truncate text-2xs text-subtle" title={variant.property}>
        {variant.property}
      </span>
      <ul className="m-0 flex list-none flex-wrap gap-1 p-0">
        {variant.values.map((value) => (
          <li
            key={value}
            className="max-w-full truncate rounded-sm bg-field px-1.5 py-0.5 text-2xs text-text"
            title={value}
          >
            {value}
          </li>
        ))}
      </ul>
    </div>
  );
}
