type BulletListProps = {
  readonly items: readonly string[];
  readonly ordered: boolean;
};

export function BulletList({ items, ordered }: BulletListProps) {
  const Tag = ordered ? "ol" : "ul";
  const marker = ordered ? "list-decimal" : "list-disc";

  return (
    <Tag className={`flex ${marker} flex-col gap-2 pl-5`}>
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </Tag>
  );
}
