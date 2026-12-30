/**
 * A fund is stored by its full name, class included, because each class has
 * its own price. Shown on a card, the name and the class read better apart.
 */
export function splitFundClass(asset: string): { name: string; share: string | null } {
  const match = asset.match(/^(.+?)\s+-\s+(clase\s.+)$/i);
  return match ? { name: match[1], share: match[2] } : { name: asset, share: null };
}
