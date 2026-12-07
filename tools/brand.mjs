// Auryn's mark, "merge into light": two rounded tiles set on a diagonal. Where they meet, light
// comes through. Two tiles meeting is the merge; the light is the Aurora meter and Light up;
// the keycap build is the feel of the game.
//
// One geometry for every theme; only materials change. Everything here returns SVG strings,
// rendered by tools/generate-assets.mjs (app assets) and tools/brand-sheets.mjs (previews).
//
// Geometry (units of the 400 × 400 mark box, the same box the splash images use):
//   tile 228 × 228, corner radius 60, back tile top-right, front tile bottom-left, offset 124 on
//   both axes → the tiles overlap in a 104 × 104 square (46% of a tile: big enough to read
//   as light at 60 px). Its top-right corner is the front
//   tile's corner and its bottom-left corner the back tile's, so both are rounded.
//   The light is exactly that intersection, inside the front face. No rectangle sits on top,
//   and no outline crosses it.
// Light comes from the top left: highlights on top faces, slabs and shadow below.

export const GEO = {
  box: 400,
  tile: 228,
  radius: 60,
  offset: 124,
  /** Width of the two tiles together (tile + offset). */
  span: 352,
  // Shared placement: centred on the Arcade silhouette (tiles + slab), used by every theme so
  // native → themed splash never jumps.
  x0: (400 - 352) / 2,
  y0: (400 - (352 + 24)) / 2,
};

export const THEMES = {
  arcade: {
    id: 'arcade',
    outline: '#0B0F2E',
    stroke: 12,
    depth: 24,
    back: { top: '#D2B0FF', bottom: '#9A5CFF', slab: '#5B2BB8' },
    front: { top: '#8CF7D6', bottom: '#3FD9AE', slab: '#1E9C7C' },
    core: '#FFF6D6',
    accent: '#FFD25A',
    shine: 0.34,
    sky: ['#3B2394', '#24307F', '#141C52'],
    lift: 0.16, // radial lift behind the mark
    band: null,
    shadow: 0.38,
    androidBg: '#24307F',
  },
  aurora: {
    id: 'aurora',
    outline: null,
    stroke: 0,
    depth: 10,
    back: { top: '#D6C6FA', bottom: '#9272E8', slab: '#4B3A8E' },
    front: { top: '#B4FAE7', bottom: '#35D8AC', slab: '#1C7F69' },
    core: '#F2FFFA',
    accent: '#91F4DA',
    shine: 0.22,
    sky: ['#0C1630', '#090F20', '#070B16'],
    lift: 0.1,
    band: ['#35D8AC', '#78D9F5'],
    shadow: 0.5,
    androidBg: '#090F20',
  },
  sunset: {
    id: 'sunset',
    outline: '#2A0B33',
    stroke: 12,
    depth: 24,
    back: { top: '#FFC2E0', bottom: '#FF6FA8', slab: '#9E2A60' },
    front: { top: '#FFE680', bottom: '#FFB020', slab: '#A85A00' },
    core: '#FFFBEF',
    accent: '#FFE066',
    shine: 0.36,
    sky: ['#FF8A5B', '#C93F8E', '#3E176E'],
    lift: 0.14,
    band: null,
    shadow: 0.42,
    androidBg: '#C93F8E',
  },
};

const fourPoint = (cx, cy, r) => {
  // A soft four-point sparkle: concave sides, rounded tips.
  const k = r * 0.2;
  return `M ${cx} ${cy - r} Q ${cx + k} ${cy - k} ${cx + r} ${cy} Q ${cx + k} ${cy + k} ${cx} ${cy + r} Q ${cx - k} ${cy + k} ${cx - r} ${cy} Q ${cx - k} ${cy - k} ${cx} ${cy - r} Z`;
};

/**
 * The mark in one theme, as SVG elements in the 400-unit box.
 * `variant`: 'A' lit intersection (chosen), 'B' frosted intersection + four-point sparkle.
 * `parts`: which layers to draw (the launch animation moves them separately).
 */
export function markSvg(t, { variant = 'A', id = t.id, parts = ['back', 'front', 'light'] } = {}) {
  const { tile: T, radius: R, offset: O, x0, y0 } = GEO;
  const D = t.depth;
  const W = t.stroke;
  const bx = x0 + O, by = y0; // back tile
  const fx = x0, fy = y0 + O; // front tile
  const ix = x0 + O, iy = y0 + O, I = T - O; // intersection square
  const line = t.outline ? `stroke="${t.outline}" stroke-width="${W}" stroke-linejoin="round"` : '';

  const defs = `
    <defs>
      <linearGradient id="${id}-fb" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stop-color="${t.back.top}"/><stop offset="1" stop-color="${t.back.bottom}"/></linearGradient>
      <linearGradient id="${id}-ff" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stop-color="${t.front.top}"/><stop offset="1" stop-color="${t.front.bottom}"/></linearGradient>
      <linearGradient id="${id}-sh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="${t.shine}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <radialGradient id="${id}-lg" cx="0.5" cy="0.5" r="0.75"><stop offset="0" stop-color="#FFFFFF"/><stop offset="0.6" stop-color="${t.core}"/><stop offset="1" stop-color="${t.accent}" stop-opacity="0.9"/></radialGradient>
      <filter id="${id}-glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="14"/></filter>
      <filter id="${id}-spark" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="5"/></filter>
      <!-- The front face, inset by half the outline: light never covers the ink edge. -->
      <clipPath id="${id}-clipF"><rect x="${fx + W / 2}" y="${fy + W / 2}" width="${T - W}" height="${T - W}" rx="${R - W / 2}"/></clipPath>
    </defs>`;

  // A keycap: slab under, face on top, a pill of shine near the top edge.
  const key = (x, y, c, grad) => `
    <rect x="${x}" y="${y + D}" width="${T}" height="${T}" rx="${R}" fill="${c.slab}" ${line}/>
    <rect x="${x}" y="${y}" width="${T}" height="${T}" rx="${R}" fill="url(#${grad})" ${line}/>
    ${t.outline ? '' : `<rect x="${x + 1.5}" y="${y + 1.5}" width="${T - 3}" height="${T - 3}" rx="${R - 1.5}" fill="none" stroke="#fff" stroke-opacity="0.28" stroke-width="3"/>`}
    <rect x="${x + 30}" y="${y + 16}" width="${T - 60}" height="40" rx="20" fill="url(#${id}-sh)"/>`;

  const intersection = (fill, extra = '') =>
    `<g clip-path="url(#${id}-clipF)"><rect x="${bx}" y="${by}" width="${T}" height="${T}" rx="${R}" fill="${fill}" ${extra}/></g>`;

  // Glow first, blurred after clipping so it spills past the intersection onto both faces.
  const lightA = `
    <g filter="url(#${id}-glow)" opacity="0.8">${intersection(t.accent)}</g>
    ${intersection(`url(#${id}-lg)`)}`;
  const cx = ix + I / 2, cy = iy + I / 2;
  const lightB = `
    ${intersection('#fff', 'opacity="0.38"')}
    <path d="${fourPoint(cx, cy, I * 0.62)}" fill="${t.accent}" opacity="0.9" filter="url(#${id}-spark)"/>
    <path d="${fourPoint(cx, cy, I * 0.46)}" fill="${t.core}"/>`;

  const layers = {
    back: key(bx, by, t.back, `${id}-fb`),
    front: key(fx, fy, t.front, `${id}-ff`),
    light: variant === 'B' ? lightB : lightA,
  };
  return defs + parts.map((p) => layers[p]).join('');
}

/** The background of a 1024 icon in one theme. */
export function iconBackground(t, id = t.id) {
  const band = t.band
    ? `<path d="M -160 300 C 200 120, 560 420, 1180 140" stroke="url(#${id}-band)" stroke-width="260" fill="none" opacity="0.34" filter="url(#${id}-soft)"/>`
    : '';
  return `
    <defs>
      <linearGradient id="${id}-sky" x1="0" y1="0" x2="0.25" y2="1"><stop offset="0" stop-color="${t.sky[0]}"/><stop offset="0.55" stop-color="${t.sky[1]}"/><stop offset="1" stop-color="${t.sky[2]}"/></linearGradient>
      ${t.band ? `<linearGradient id="${id}-band" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${t.band[0]}"/><stop offset="1" stop-color="${t.band[1]}"/></linearGradient>` : ''}
      <radialGradient id="${id}-lift" cx="0.5" cy="0.47" r="0.5"><stop offset="0" stop-color="#fff" stop-opacity="${t.lift}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
      <filter id="${id}-soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="70"/></filter>
      <filter id="${id}-shadow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="26"/></filter>
    </defs>
    <rect width="1024" height="1024" fill="url(#${id}-sky)"/>
    ${band}
    <circle cx="512" cy="482" r="470" fill="url(#${id}-lift)"/>`;
}

/** Mark placed in a 1024 canvas: `width` = visible width of the two tiles in px. */
export function placedMark(t, width, opts = {}) {
  const s = width / GEO.span;
  const B = GEO.box * s;
  const x = 512 - B / 2;
  const y = 512 - B / 2;
  const shadow = opts.shadow === false || !t.shadow
    ? ''
    : `<ellipse cx="${512 + 6 * s}" cy="${y + (GEO.y0 + GEO.span + t.depth + 6) * s}" rx="${170 * s}" ry="${18 * s}" fill="#000" opacity="${t.shadow}" filter="url(#${t.id}-shadow)"/>`;
  return `${shadow}<g transform="translate(${x} ${y}) scale(${s})">${markSvg(t, opts)}</g>`;
}

// Visible mark width in the 1024 icon: 64% of the canvas (inside the 60–70% target), chosen
// by eye at 60 px and 32 px against the squircle mask.
export const ICON_MARK = 655;
// Android adaptive foreground: the 66 dp safe circle of the 108 dp canvas is 626 px wide;
// the mark's diagonal stays inside it.
export const ADAPTIVE_MARK = 430;

export const iconSvg = (t, variant = 'A') =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">${iconBackground(t)}${placedMark(t, ICON_MARK, { variant })}</svg>`;

export const adaptiveForegroundSvg = (t) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024"><defs><filter id="${t.id}-shadow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="20"/></filter></defs>${placedMark(t, ADAPTIVE_MARK)}</svg>`;

export const adaptiveBackgroundSvg = (t) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">${iconBackground(t)}</svg>`;

/**
 * Monochrome (Android themed icons): pure silhouette, no stacked opacity. Two solid tiles
 * separated by a cut along the front tile's edge, and the intersection kept solid (it is light).
 */
export function monochromeSvg() {
  const s = ADAPTIVE_MARK / GEO.span;
  const B = GEO.box * s;
  const { tile: T, radius: R, offset: O, x0, y0 } = GEO;
  const cut = 22;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
    <defs>
      <mask id="m"><rect width="400" height="400" fill="#000"/>
        <rect x="${x0 + O}" y="${y0}" width="${T}" height="${T}" rx="${R}" fill="#fff"/>
        <rect x="${x0}" y="${y0 + O}" width="${T}" height="${T}" rx="${R}" fill="#000" stroke="#000" stroke-width="${cut * 2}"/>
        <rect x="${x0}" y="${y0 + O}" width="${T}" height="${T}" rx="${R}" fill="#fff"/>
      </mask>
    </defs>
    <g transform="translate(${512 - B / 2} ${512 - B / 2}) scale(${s})"><rect width="400" height="400" fill="#fff" mask="url(#m)"/></g>
  </svg>`;
}

/** A transparent 400-unit mark (splash). */
export const splashMarkSvg = (t, opts = {}) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">${markSvg(t, opts)}</svg>`;
