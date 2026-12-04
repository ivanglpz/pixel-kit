export function tint(color: string, percent: number): string {
  const safe = Math.max(0, Math.min(100, percent));
  return `color-mix(in srgb, ${color} ${safe}%, transparent)`;
}
