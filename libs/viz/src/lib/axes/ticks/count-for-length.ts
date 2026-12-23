/** Returns the number of ticks that fit in the length at the spacing. At least 1. */
export function getCountForLength(length: number, spacing: number): number {
  return Math.max(1, Math.floor(length / spacing));
}
