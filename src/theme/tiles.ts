import { skin, SKINS } from './skins';

/**
 * Tile materials. Colour IS progress: each step moves along the aurora, from midnight
 * slate through emerald and ice to champagne, then into designed variants beyond 2048.
 * The number is always the strongest element; contrast is enforced in tiles.test.ts.
 */
export type TileTier = 'satin' | 'clear' | 'lit' | 'radiant';

export interface TileMaterial {
  top: string;
  bottom: string;
  number: string;
  /** Strength of the top-edge highlight (luminous edge). */
  edge: number;
  tier: TileTier;
  /** Colour of the soft light the tile throws at high tiers (and of its merge halo). */
  glow: string;
}

/** Every designed tile value (all skins design the same ladder; see skins.ts for colours). */
export const TILE_VALUES = Object.keys(SKINS.arcade.tiles).map(Number);

export function tileMaterial(value: number): TileMaterial {
  const palette = skin().tiles;
  // Above the designed range, stay on the final designed variant rather than a low tile.
  return palette[value] ?? palette[65536];
}

/**
 * Font size from tile side and digit count, for Rowdies Bold (≈0.74 em per wide digit).
 * ≈35 / 32 / 26 / 20 / 17 / 14 at a 72pt tile: the widest number of each length keeps
 * clear of the tile's rounded corners (checked in theme.test.ts).
 */
export function tileFontSize(tileSide: number, value: number): number {
  const digits = String(value).length;
  const ratio = digits <= 1 ? 0.48 : digits === 2 ? 0.44 : digits === 3 ? 0.36 : digits === 4 ? 0.28 : digits === 5 ? 0.232 : 0.2;
  return Math.round(tileSide * ratio);
}
