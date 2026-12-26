/** Ice-cream artwork by catalog id. Unknown flavors simply have none. */
const POTS = new Set([
  'choco-q', 'choco-m', 'cookies-q', 'cookies-m', 'dubai-q', 'dubai-m', 'menta-q', 'menta-m', 'frutilla-q',
]);

/** The pot of that size, or the small one when the size has no drawing. */
export function potImage(flavorId: string, sizeId = 'q'): string | null {
  const key = [`${flavorId}-${sizeId}`, `${flavorId}-q`].find((candidate) => POTS.has(candidate));
  return key ? `/images/art/pot-${key}.webp` : null;
}

/** Pot size and count of each combo, only to pick its drawing. */
const COMBOS: Record<string, { size: string; pots: number }> = {
  deg: { size: 'q', pots: 2 },
  sem: { size: 'm', pots: 2 },
  club: { size: 'q', pots: 8 },
};

/** One image per flavor in a cart line: `h|<flavor>|<size>` or `c|<combo>|<chocolate pots>`. */
export function lineImages(cartKey: string): (string | null)[] {
  const [kind, id = '', variant = ''] = cartKey.split('|');
  if (kind === 'h') return [potImage(id, variant)];
  const combo = COMBOS[id];
  if (!combo) return [null];
  return comboImages(id, Number(variant));
}

export function comboImages(comboId: string, chocolatePots?: number): (string | null)[] {
  const combo = COMBOS[comboId];
  if (!combo) return [null];
  const chocolate = chocolatePots ?? combo.pots / 2;
  const flavors = [chocolate > 0 && 'choco', chocolate < combo.pots && 'cookies'].filter((id) => id !== false);
  return flavors.map((flavor) => potImage(flavor, combo.size));
}
