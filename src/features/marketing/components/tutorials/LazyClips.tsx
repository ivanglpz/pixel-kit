import dynamic from "next/dynamic";

function ClipPlaceholder() {
  return (
    <div className="rounded-2xl border border-border bg-muted p-[3.5%]">
      <div className="aspect-[16/10] rounded-xl border border-border bg-card" />
    </div>
  );
}

function ScenePlaceholder() {
  return (
    <div className="rounded-3xl border border-border bg-muted p-[4%]">
      <div className="aspect-[16/10] rounded-xl border border-border bg-card" />
    </div>
  );
}

export const LazyClipPlayer = dynamic(
  () =>
    import("@/features/marketing/components/tutorials/ClipPlayer").then(
      (module) => module.ClipPlayer,
    ),
  { ssr: false, loading: ClipPlaceholder },
);

export const LazyMcpScene = dynamic(
  () =>
    import("@/features/marketing/components/tutorials/McpScene").then(
      (module) => module.McpScene,
    ),
  { ssr: false, loading: ScenePlaceholder },
);
