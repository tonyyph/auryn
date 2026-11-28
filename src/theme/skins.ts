import type { KeyTone } from './colors';
import type { TileMaterial } from './tiles';

/**
 * Skins: the player-selectable looks. Rules, layout and motion are shared; a skin only
 * decides materials: key colours, outlines, panels, the board tray, the sky, the tile
 * palette, the logo and whether display type carries a hard drop.
 *
 * The active skin is read at render time (see `skin()`); `themed()` stylesheets and the
 * token getters in colors.ts / tiles.ts / typography.ts all follow it.
 */
export type SkinId = 'arcade' | 'aurora' | 'sunset';
export const SKIN_IDS: readonly SkinId[] = ['arcade', 'aurora', 'sunset'];

export type ToneName = 'mint' | 'gold' | 'violet' | 'blue' | 'ink' | 'disabled';

export interface Skin {
  id: SkinId;
  /** Outline colour around game objects; with `stroke` 0 it is only used as a slab shadow. */
  outline: string;
  stroke: number;
  /** Hard drop under display type. */
  drop: boolean;
  /** Opacity of the pill of shine across key faces. */
  shine: number;
  tones: Record<ToneName, KeyTone>;
  panel: { top: string; bottom: string; rim: string };
  cell: { top: string; bottom: string };
  /** Background gradient (top → bottom) and how strongly the aurora ribbons show over it. */
  sky: readonly [string, string, string];
  auroraOpacity: number;
  /** Per-letter logo colours; null = white with a mint accent. */
  logo: readonly string[] | null;
  badge: string;
  tiles: Record<number, TileMaterial>;
}

/** The night-sky tile palette (the original look): midnight slate through ice to champagne. */
const NIGHT_TILES: Record<number, TileMaterial> = {
  2: { top: '#23334D', bottom: '#19263D', number: '#E4ECFA', edge: 0.14, tier: 'satin', glow: '#5A7AA8' },
  4: { top: '#2B4660', bottom: '#20374E', number: '#E6F4FD', edge: 0.15, tier: 'satin', glow: '#6A9CC4' },
  8: { top: '#286364', bottom: '#1C494E', number: '#E1FFF6', edge: 0.16, tier: 'satin', glow: '#4FB3A7' },
  16: { top: '#2B806E', bottom: '#22665B', number: '#F0FFF8', edge: 0.18, tier: 'satin', glow: '#35D8AC' },
  32: { top: '#71D8B9', bottom: '#4BB89D', number: '#102E2A', edge: 0.3, tier: 'clear', glow: '#91F4DA' },
  64: { top: '#93E1EB', bottom: '#63BDCE', number: '#123039', edge: 0.32, tier: 'clear', glow: '#78D9F5' },
  128: { top: '#A2C4F5', bottom: '#7D9DD6', number: '#182942', edge: 0.34, tier: 'clear', glow: '#A5B8FF' },
  256: { top: '#B6AFF0', bottom: '#9387D1', number: '#282440', edge: 0.34, tier: 'lit', glow: '#A5B8FF' },
  512: { top: '#CCB4ED', bottom: '#AC8BD3', number: '#32233F', edge: 0.36, tier: 'lit', glow: '#C2A6F5' },
  1024: { top: '#E1B4D9', bottom: '#C48FBD', number: '#3C2540', edge: 0.38, tier: 'lit', glow: '#D6A0D9' },
  2048: { top: '#F3E3B7', bottom: '#D9BD85', number: '#40351E', edge: 0.5, tier: 'radiant', glow: '#F1DDAF' },
  4096: { top: '#D9F7EC', bottom: '#A6DFCB', number: '#123A31', edge: 0.5, tier: 'radiant', glow: '#91F4DA' },
  8192: { top: '#E6ECF5', bottom: '#B5C3D7', number: '#1C2636', edge: 0.5, tier: 'radiant', glow: '#C9D6EA' },
  16384: { top: '#BFF3E4', bottom: '#AFA9EE', number: '#1E2440', edge: 0.5, tier: 'radiant', glow: '#A5B8FF' },
  32768: { top: '#2E4688', bottom: '#3A2A72', number: '#F1DDAF', edge: 0.42, tier: 'radiant', glow: '#9272E8' },
  65536: { top: '#3E3322', bottom: '#211B12', number: '#F1DDAF', edge: 0.46, tier: 'radiant', glow: '#F1DDAF' },
};

/** Game palette: the same ladder with bright, distinct low tiles and white numerals. */
const GAME_TILES: Record<number, TileMaterial> = {
  ...NIGHT_TILES,
  2: { top: '#5565AD', bottom: '#45549A', number: '#FFFFFF', edge: 0.14, tier: 'satin', glow: '#5A7AA8' },
  4: { top: '#3A73B0', bottom: '#2E6098', number: '#FFFFFF', edge: 0.15, tier: 'satin', glow: '#6A9CC4' },
  8: { top: '#2A8079', bottom: '#216A64', number: '#FFFFFF', edge: 0.16, tier: 'satin', glow: '#4FB3A7' },
  16: { top: '#227E58', bottom: '#1A6A49', number: '#FFFFFF', edge: 0.18, tier: 'satin', glow: '#35D8AC' },
};

const GAME_TONES: Record<ToneName, KeyTone> = {
  mint: { top: '#2AA953', bottom: '#1B8F41', depth: '#0F6A2E', text: '#FFFFFF', glow: '#35D8AC' },
  gold: { top: '#FFD25A', bottom: '#F5A623', depth: '#B86E00', text: '#3A1E00', glow: '#F1DDAF' },
  violet: { top: '#9A5CFF', bottom: '#7034E0', depth: '#4A1FA6', text: '#FFFFFF', glow: '#9272E8' },
  blue: { top: '#3E8BFF', bottom: '#2364E0', depth: '#163F9E', text: '#FFFFFF', glow: '#78D9F5' },
  ink: { top: '#46549A', bottom: '#2F3B78', depth: '#1B2352', text: '#FFFFFF' },
  disabled: { top: '#353C60', bottom: '#2A3052', depth: '#191D38', text: '#8A93B8' },
};

export const SKINS: Record<SkinId, Skin> = {
  /** Casual game UI: ink outlines, saturated keys, a royal purple sky. */
  arcade: {
    id: 'arcade',
    outline: '#0B0F2E',
    stroke: 2.5,
    drop: true,
    shine: 0.26,
    tones: GAME_TONES,
    panel: { top: '#3A47A8', bottom: '#28307A', rim: 'rgba(255,255,255,0.22)' },
    cell: { top: '#151A4E', bottom: '#1F2766' },
    sky: ['#3B2394', '#24307F', '#141C52'],
    auroraOpacity: 1,
    logo: ['#7CF3D0', '#78D9F5', '#FFD25A', '#C69BFF', '#FF8FB8'],
    badge: '#FF3D5A',
    tiles: GAME_TILES,
  },
  /** The original night look: no outlines, pastel keycaps, midnight panels, a quiet sky. */
  aurora: {
    id: 'aurora',
    outline: 'rgba(3, 6, 14, 0.8)',
    stroke: 0,
    drop: false,
    shine: 0.14,
    tones: {
      mint: { top: '#B4FAE7', bottom: '#78E3C5', depth: '#2E9C80', text: '#06241E', glow: '#35D8AC' },
      gold: { top: '#F8EAC4', bottom: '#DDBF83', depth: '#9C7B3F', text: '#3A2D12', glow: '#F1DDAF' },
      violet: { top: '#C9B8FF', bottom: '#9A86F0', depth: '#5B47B0', text: '#1D1440', glow: '#9272E8' },
      blue: { top: '#A9CBF7', bottom: '#7FA8E6', depth: '#4569A8', text: '#0E2340', glow: '#78D9F5' },
      ink: { top: '#22324D', bottom: '#18253B', depth: '#0A111F', text: '#EAF1FF' },
      disabled: { top: '#141E31', bottom: '#111A2B', depth: '#0A101C', text: '#5E6F8A' },
    },
    panel: { top: '#17243A', bottom: '#111D31', rim: 'rgba(196,220,255,0.12)' },
    cell: { top: '#111C31', bottom: '#17253D' },
    sky: ['#0C1630', '#090F20', '#070B16'],
    auroraOpacity: 1,
    logo: null,
    badge: '#35D8AC',
    tiles: NIGHT_TILES,
  },
  /** Sunset arcade: the game look on a warm coral-to-plum sky. */
  sunset: {
    id: 'sunset',
    outline: '#2A0B33',
    stroke: 2.5,
    drop: true,
    shine: 0.28,
    tones: {
      ...GAME_TONES,
      blue: { top: '#1E9DB4', bottom: '#16839A', depth: '#0B5566', text: '#FFFFFF', glow: '#78D9F5' },
      ink: { top: '#8A4FB0', bottom: '#6A3590', depth: '#431E5E', text: '#FFFFFF' },
      disabled: { top: '#5B3A6E', bottom: '#4A2E5C', depth: '#2E1A3B', text: '#C2A9D1' },
    },
    panel: { top: '#8A3FA8', bottom: '#5E2380', rim: 'rgba(255,255,255,0.24)' },
    cell: { top: '#3A1556', bottom: '#4A1D6A' },
    sky: ['#FF8A5B', '#C93F8E', '#3E176E'],
    auroraOpacity: 0.45,
    logo: ['#FFE066', '#FF9E6E', '#FFFFFF', '#7CF3D0', '#FFB3D9'],
    badge: '#FF3D5A',
    tiles: GAME_TILES,
  },
};

let current: Skin = SKINS.arcade;

/**
 * Live bindings for the active skin's outline: importers read them at use time, so they
 * follow `setSkin`. `STROKE` 0 means the skin draws no outlines.
 */
export let OUTLINE = current.outline;
export let STROKE = current.stroke;

/** The active skin. Read during render, never cached across a skin change. */
export const skin = () => current;

/** Switches the active skin. Called by the root layout before the tree renders. */
export function setSkin(id: SkinId) {
  current = SKINS[id] ?? SKINS.arcade;
  OUTLINE = current.outline;
  STROKE = current.stroke;
}

/**
 * A stylesheet per skin, built on first use and cached. Returns a stand-in whose property
 * reads resolve against the active skin's sheet, so `styles.x` call sites stay unchanged.
 */
export function themed<T extends object>(factory: () => T): T {
  const cache = new Map<SkinId, T>();
  const sheet = () => {
    let s = cache.get(current.id);
    if (!s) {
      s = factory();
      cache.set(current.id, s);
    }
    return s;
  };
  return new Proxy({} as T, { get: (_t, key) => (sheet() as Record<string | symbol, unknown>)[key] });
}
