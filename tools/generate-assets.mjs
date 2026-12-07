// Generates Auryn's raster assets from SVG with @resvg/resvg-js:
// theme app icons, Android adaptive layers, splash marks, favicon, and the pre-blurred aurora
// layers the app animates with cheap transforms. All artwork is original geometry.
// Re-run with `pnpm assets`.
import { Resvg } from '@resvg/resvg-js';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { adaptiveBackgroundSvg, adaptiveForegroundSvg, iconSvg, monochromeSvg, splashMarkSvg, THEMES } from './brand.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const A = path.join(ROOT, 'assets');
fs.mkdirSync(path.join(A, 'aurora'), { recursive: true });

function render(svg, file, width) {
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: width }, background: 'rgba(0,0,0,0)' }).render().asPng();
  fs.writeFileSync(path.join(A, file), png);
  console.log('wrote', file, `${(png.length / 1024).toFixed(0)} KB`);
}

const C = {
  base: '#070B16',
  deep: '#090F20',
  elevated: '#0D1629',
  emerald: '#35D8AC',
  mint: '#91F4DA',
  cyan: '#78D9F5',
  periwinkle: '#A5B8FF',
  lavender: '#C2A6F5',
  violet: '#9272E8',
  champagne: '#F1DDAF',
};

// ---------- Brand: icons, Android layers, splash marks (geometry and materials in brand.mjs) ----------
// "Merge into light": the same two tiles in every theme; only the material changes.
// Previews and vector sources: `node tools/brand-sheets.mjs` → design/brand/.

/** Opaque icons: resvg always writes RGBA, so drop the channel and write RGB with an sRGB chunk. */
function renderOpaque(svg, file, width) {
  const img = new Resvg(svg, { fitTo: { mode: 'width', value: width }, background: '#000000' }).render();
  const { width: w, height: h, pixels } = img;
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 3 + 1)] = 0; // filter: none
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, o = y * (w * 3 + 1) + 1 + x * 3;
      raw[o] = pixels[i];
      raw[o + 1] = pixels[i + 1];
      raw[o + 2] = pixels[i + 2];
    }
  }
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (buf) => {
    let c = 0xffffffff;
    for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const sum = Buffer.alloc(4);
    sum.writeUInt32BE(crc(body));
    return Buffer.concat([len, body, sum]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: RGB
  const out = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('sRGB', Buffer.from([0])), // perceptual
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
  fs.writeFileSync(path.join(A, file), out);
  console.log('wrote', file, `${(out.length / 1024).toFixed(0)} KB (RGB)`);
}

fs.mkdirSync(path.join(A, 'app-icons'), { recursive: true });
fs.mkdirSync(path.join(A, 'splash'), { recursive: true });

// App icons: Arcade (the default theme) is the primary; Aurora and Sunset are alternates
// (expo-alternate-app-icons, switched by src/services/appIcon.ts).
renderOpaque(iconSvg(THEMES.arcade), 'icon.png', 1024);
for (const id of ['arcade', 'aurora', 'sunset']) renderOpaque(iconSvg(THEMES[id]), `app-icons/${id}.png`, 1024);
renderOpaque(iconSvg(THEMES.arcade), 'favicon.png', 64);

// Android adaptive: the primary has a sky image behind its own safe-zone foreground; the
// alternates take a foreground and a flat colour (all the plugin supports). Monochrome is a
// pure silhouette for themed icons.
render(adaptiveBackgroundSvg(THEMES.arcade), 'android-icon-background.png', 1024);
render(adaptiveForegroundSvg(THEMES.arcade), 'android-icon-foreground.png', 1024);
render(adaptiveForegroundSvg(THEMES.aurora), 'app-icons/aurora-foreground.png', 1024);
render(adaptiveForegroundSvg(THEMES.sunset), 'app-icons/sunset-foreground.png', 1024);
render(monochromeSvg(), 'android-icon-monochrome.png', 1024);

// Splash. Native (fixed in the binary, theme-neutral): the Aurora mark on the night base.
// In-app (LaunchSplash): per theme, the whole mark and its three layers, all in the same
// 400-unit box, so the native image hands over and the layers move without a jump.
render(splashMarkSvg(THEMES.aurora), 'splash-icon.png', 1024);
for (const id of ['arcade', 'aurora', 'sunset']) {
  const t = THEMES[id];
  render(splashMarkSvg(t), `splash/${id}.png`, 1024);
  for (const part of ['back', 'front', 'light']) render(splashMarkSvg(t, { parts: [part], id: `${id}-${part}` }), `splash/${id}-${part}.png`, 1024);
}

// ---------- Aurora layers (transparent PNGs, animated in-app with transforms) ----------
// Canvas 1000 × 2000 (portrait); the app scales it to cover the screen with a little overscan.
const W = 1000;
const H = 2000;
const blur = (id, sd) => `<filter id="${id}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${sd}"/></filter>`;

// Primary: a wide, curved emerald→cyan ribbon across the top, leaning right. Soft centre, dissolving edges.
render(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    <defs>
      <linearGradient id="p" x1="0" y1="0" x2="1" y2="0.2"><stop offset="0" stop-color="${C.emerald}"/><stop offset="0.6" stop-color="#5ED9D2"/><stop offset="1" stop-color="${C.cyan}"/></linearGradient>
      ${blur('b1', 95)}${blur('b2', 45)}
    </defs>
    <path d="M -200 640 C 140 330, 470 650, 780 340 S 1150 120, 1250 40" stroke="url(#p)" stroke-width="320" fill="none" opacity="0.5" filter="url(#b1)"/>
    <path d="M -150 600 C 160 360, 470 620, 780 350 S 1120 150, 1220 70" stroke="${C.mint}" stroke-width="70" fill="none" opacity="0.3" filter="url(#b2)"/>
  </svg>`,
  'aurora/primary.png',
  W,
);

// Secondary: a dimmer violet→lavender drift low and to the left, balancing colour without symmetry.
render(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    <defs>
      <linearGradient id="s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${C.violet}"/><stop offset="1" stop-color="${C.lavender}"/></linearGradient>
      ${blur('b3', 120)}
    </defs>
    <path d="M -250 1720 C 100 1520, 420 1800, 760 1600 S 1100 1500, 1200 1560" stroke="url(#s)" stroke-width="360" fill="none" opacity="0.34" filter="url(#b3)"/>
  </svg>`,
  'aurora/secondary.png',
  W,
);

// Milestone flare: a champagne→mint ribbon through the middle, shown once at 2048.
render(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    <defs>
      <linearGradient id="f" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${C.mint}"/><stop offset="0.5" stop-color="${C.champagne}"/><stop offset="1" stop-color="${C.lavender}"/></linearGradient>
      ${blur('b4', 80)}${blur('b5', 30)}
    </defs>
    <path d="M -200 1150 C 200 860, 520 1180, 820 900 S 1150 700, 1250 640" stroke="url(#f)" stroke-width="260" fill="none" opacity="0.55" filter="url(#b4)"/>
    <path d="M -150 1120 C 220 880, 520 1150, 820 910 S 1130 720, 1220 670" stroke="#FFF6E0" stroke-width="40" fill="none" opacity="0.4" filter="url(#b5)"/>
  </svg>`,
  'aurora/flare.png',
  W,
);

// Vignette: darkens the edges so the centre (the board) holds the eye.
render(
  `<svg xmlns="http://www.w3.org/2000/svg" width="500" height="1000" viewBox="0 0 500 1000">
    <defs><radialGradient id="v" cx="0.5" cy="0.48" r="0.75"><stop offset="0.45" stop-color="${C.base}" stop-opacity="0"/><stop offset="1" stop-color="#03050B" stop-opacity="0.8"/></radialGradient></defs>
    <rect width="500" height="1000" fill="url(#v)"/>
  </svg>`,
  'aurora/vignette.png',
  500,
);

// Grain: a tiny tiling noise texture, drawn at very low opacity to break gradient banding.
{
  const N = 128;
  let seed = 7;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  let rects = '';
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const v = rnd();
      if (v > 0.5) rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="#fff" opacity="${((v - 0.5) * 0.5).toFixed(3)}"/>`;
    }
  render(`<svg xmlns="http://www.w3.org/2000/svg" width="${N}" height="${N}" viewBox="0 0 ${N} ${N}">${rects}</svg>`, 'aurora/grain.png', N);
}
