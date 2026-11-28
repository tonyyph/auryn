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
  /** Panels: framed boards and dialogs. */
  panel: { top: '#3A47A8', bottom: '#28307A', inner: '#1C2260', rim: 'rgba(255,255,255,0.22)' },
  badge: '#FF3D5A',
  shadow: '#02040A',
} as const;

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

/** The cartoon outline every game object wears. */
export const OUTLINE = '#0B0F2E';

export const keyTones = {
  /** "Go": Play, confirm. The aurora's mint, pushed to a game green. */
  mint: { top: '#2AA953', bottom: '#1B8F41', depth: '#0F6A2E', text: '#FFFFFF', glow: '#35D8AC' },
  /** Achievement: records, 2048, milestones. */
  gold: { top: '#FFD25A', bottom: '#F5A623', depth: '#B86E00', text: '#3A1E00', glow: '#F1DDAF' },
  /** The daily challenge, and power-ups like Undo. */
  violet: { top: '#9A5CFF', bottom: '#7034E0', depth: '#4A1FA6', text: '#FFFFFF', glow: '#9272E8' },
  /** Secondary actions. */
  blue: { top: '#3E8BFF', bottom: '#2364E0', depth: '#163F9E', text: '#FFFFFF', glow: '#78D9F5' },
  /** Neutral keys (nav, dock). */
  ink: { top: '#46549A', bottom: '#2F3B78', depth: '#1B2352', text: '#FFFFFF' },
  disabled: { top: '#353C60', bottom: '#2A3052', depth: '#191D38', text: '#8A93B8' },
} satisfies Record<string, KeyTone>;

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
