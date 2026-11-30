export const ASSET_CARD_SKELETON_MAX = 12;

const SKELETON_KEYS = Array.from(
  { length: ASSET_CARD_SKELETON_MAX },
  (_, index) => `asset-card-skeleton-${index}`,
);

export function AssetCardSkeletons({ count }: { readonly count: number }) {
  return SKELETON_KEYS.slice(0, count).map((key) => (
    <div
      key={key}
      aria-hidden="true"
      className="flex animate-pulse flex-col gap-1.5 motion-reduce:animate-none"
    >
      <div className="aspect-[4/3] rounded-lg border border-edge bg-field" />
      <div className="h-3 w-2/3 rounded-sm bg-field" />
      <div className="h-2.5 w-1/3 rounded-sm bg-field" />
    </div>
  ));
}
