import { skin } from './skins';

/** Semantic colour tokens. Components read these; raw hex values live only here and in tiles.ts. */
export const colors = {
  background: {
    base: '#070B16',
    deep: '#090F20',
    elevated: '#0D1629',
  },
  surface: {
    subtle: '#111D31',
    raised: '#17243A',
    overlay: '#101A2D',
    pressed: '#1C2D43',
    /** Board shell gradient, top-left → bottom-right. */
    boardTop: '#121E35',
    boardBottom: '#0A1222',
    /** Empty cell, a touch lighter than the shell so it reads as a shallow well. */
    cellTop: '#111C31',
    cellBottom: '#17253D',
  },
  aurora: {
    emerald: '#35D8AC',
    mint: '#91F4DA',
    cyan: '#78D9F5',
    periwinkle: '#A5B8FF',
    lavender: '#C2A6F5',
    violet: '#9272E8',
    orchid: '#D6A0D9',
    champagne: '#F1DDAF',
  },
  text: {
    primary: '#F1F5FF',
    secondary: '#AAB8D0',
    tertiary: '#7F91AC',
    onLight: '#122B35',
    mint: '#B6F8E6',
    celebration: '#F1DDAF',
  },
  border: {
    subtle: 'rgba(196, 220, 255, 0.07)',
    default: 'rgba(196, 220, 255, 0.12)',
    focus: 'rgba(145, 244, 218, 0.7)',
    /** Bottom edges are darker than top edges: light comes from above. */
    bottomEdge: 'rgba(0, 0, 0, 0.28)',
  },
  highlight: {
    topEdge: 'rgba(232, 242, 255, 0.22)',
    topEdgeStrong: 'rgba(240, 248, 255, 0.34)',
  },
  state: {
    destructive: '#EF9A9A',
    destructiveSurface: '#2A1C26',
    success: '#91F4DA',
    disabledSurface: '#111A2B',
    disabledText: '#5E6F8A',
  },
  button: {
    primaryTop: '#A3F6DF',
    primaryBottom: '#7FE6C9',
    primaryPressedTop: '#8DE9CF',
    primaryPressedBottom: '#6CD5B8',
    primaryText: '#0A2028',
  },
  scrim: 'rgba(8, 6, 30, 0.72)',
  /** Panels: framed boards and dialogs (from the active skin). */
  get panel() {
    return skin().panel;
  },
  get badge() {
    return skin().badge;
  },
  shadow: '#02040A',
};

/**
 * Keycap tones: face gradient, the solid "depth" slab under it, and the label colour.
 * Labels on keys are large bold display type, so the bar is WCAG AA for large text (3:1);
 * every label also carries a hard drop shadow in the depth colour.
 */
export interface KeyTone {
  top: string;
  bottom: string;
  depth: string;
  text: string;
  glow?: string;
}

/**
 * The active skin's tones. Getters, so every read follows the skin in use; stylesheets that
 * use them are built with `themed()`.
 */
export const keyTones = {
  get mint() {
    return skin().tones.mint;
  },
  get gold() {
    return skin().tones.gold;
  },
  get violet() {
    return skin().tones.violet;
  },
  get blue() {
    return skin().tones.blue;
  },
  get ink() {
    return skin().tones.ink;
  },
  get disabled() {
    return skin().tones.disabled;
  },
};

/** Multiplies a #RRGGBB colour's channels (0..1 darkens). */
export function shade(hex: string, f: number): string {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(v * f))));
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

/** Adds alpha to a #RRGGBB colour. */
export function alpha(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

/**
 * The solid "slab" under a raised surface, as a box-shadow layer: a copy of the surface's
 * own rounded shape pushed down by `depth`, with no blur. A thick bottom border would taper
 * into the corners and leave a dark notch between the face's rounded corner and the slab.
 * Shadows take no layout space, so give the element `marginBottom: depth` where it matters.
 */
export function slab(depth: number, color: string): string {
  return `0 ${depth}px 0 0 ${color}`;
}

/** Outline colour and width of the active skin (read at render / in `themed()` sheets). */
export const outline = () => skin().outline;
