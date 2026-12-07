// Brand previews for review, written to design/brand/ (not shipped in the app):
//   source/*.svg                      vector sources of every shipped icon and splash mark
//   intersection-variants.png         A (lit intersection) vs B (sparkle), 3 themes × 5 sizes
//   icons-sizes.png                   chosen icons at 1024/180/120/60/32 and squircle/circle/rounded masks
//   icons-with-ui.png                 each icon beside the theme's real game screen
//   android.png                       adaptive icon on circle/squircle masks + monochrome
//   splash/{iphone,ipad}-{native,arcade,aurora,sunset}.png   launch frames at device pixels
//   splash-sheet.png                  those frames side by side
//
//   node tools/brand-sheets.mjs [path/to/theme/captures]
// Theme captures (optional): PNGs named 07-theme-{arcade,aurora,sunset}.png, e.g. from the
// store screenshots project. Without them the "with UI" sheet is skipped.
import { Resvg } from '@resvg/resvg-js';
import fs from 'node:fs';
import path from 'node:path';
import { adaptiveBackgroundSvg, adaptiveForegroundSvg, iconSvg, monochromeSvg, splashMarkSvg, THEMES } from './brand.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'design/brand');
fs.mkdirSync(path.join(OUT, 'source'), { recursive: true });
fs.mkdirSync(path.join(OUT, 'splash'), { recursive: true });
const IDS = ['arcade', 'aurora', 'sunset'];

const png = (svg, width) => new Resvg(svg, { fitTo: { mode: 'width', value: width }, font: { loadSystemFonts: true } }).render().asPng();
const uri = (buf) => `data:image/png;base64,${buf.toString('base64')}`;
const save = (file, svg, width) => {
  fs.writeFileSync(path.join(OUT, file), png(svg, width));
  console.log('wrote design/brand/' + file);
};
const label = (x, y, text, size = 22, color = '#C9CCE6', anchor = 'start') =>
  `<text x="${x}" y="${y}" font-family="Helvetica, Arial" font-size="${size}" font-weight="600" fill="${color}" text-anchor="${anchor}">${text}</text>`;

// iOS-like continuous corner (superellipse n = 5), a circle, and a plain rounded square.
function squircle(n, x, y) {
  const pts = [];
  for (let i = 0; i < 96; i++) {
    const a = (i / 96) * Math.PI * 2;
    const c = Math.cos(a), s = Math.sin(a);
    pts.push([x + n / 2 + (n / 2) * Math.sign(c) * Math.abs(c) ** (2 / 5), y + n / 2 + (n / 2) * Math.sign(s) * Math.abs(s) ** (2 / 5)]);
  }
  return `M ${pts.map((p) => p.map((v) => v.toFixed(2)).join(' ')).join(' L ')} Z`;
}
const MASKS = {
  squircle: (n, x, y) => squircle(n, x, y),
  circle: (n, x, y) => `M ${x + n / 2} ${y} a ${n / 2} ${n / 2} 0 1 0 0.01 0 Z`,
  rounded: (n, x, y) => `M ${x + n * 0.18} ${y} H ${x + n * 0.82} Q ${x + n} ${y} ${x + n} ${y + n * 0.18} V ${y + n * 0.82} Q ${x + n} ${y + n} ${x + n * 0.82} ${y + n} H ${x + n * 0.18} Q ${x} ${y + n} ${x} ${y + n * 0.82} V ${y + n * 0.18} Q ${x} ${y} ${x + n * 0.18} ${y} Z`,
};
let clipSeq = 0;
// An icon rasterised at exactly n px (from vector), clipped by a mask.
function iconAt(svg, n, x, y, mask = 'squircle') {
  const id = `c${++clipSeq}`;
  return `<clipPath id="${id}"><path d="${MASKS[mask](n, x, y)}"/></clipPath><image href="${uri(png(svg, n))}" x="${x}" y="${y}" width="${n}" height="${n}" clip-path="url(#${id})"/>`;
}
const sheet = (w, h, body, bg = '#1B1D2A') => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${bg}"/>${body}</svg>`;

// ---------- Sources ----------
for (const id of IDS) {
  const t = THEMES[id];
  fs.writeFileSync(path.join(OUT, `source/icon-${id}.svg`), iconSvg(t));
  fs.writeFileSync(path.join(OUT, `source/icon-${id}-variant-B.svg`), iconSvg(t, 'B'));
  fs.writeFileSync(path.join(OUT, `source/splash-${id}.svg`), splashMarkSvg(t));
  fs.writeFileSync(path.join(OUT, `source/android-foreground-${id}.svg`), adaptiveForegroundSvg(t));
}
fs.writeFileSync(path.join(OUT, 'source/android-background-arcade.svg'), adaptiveBackgroundSvg(THEMES.arcade));
fs.writeFileSync(path.join(OUT, 'source/android-monochrome.svg'), monochromeSvg());
console.log('wrote design/brand/source/*.svg');

// ---------- Intersection variants: A vs B ----------
{
  const sizes = [240, 180, 120, 60, 32];
  const colX = [220, 500, 720, 880, 980];
  let body = label(30, 50, 'Intersection: A = lit overlap (true intersection)   ·   B = frosted overlap + four-point sparkle', 24, '#fff');
  sizes.forEach((n, i) => (body += label(colX[i] + n / 2, 90, `${n}px`, 18, '#8A90B0', 'middle')));
  let y = 120;
  for (const id of IDS) {
    for (const v of ['A', 'B']) {
      body += label(30, y + 60, `${THEMES[id].id} · ${v}`, 22);
      sizes.forEach((n, i) => (body += iconAt(iconSvg(THEMES[id], v), n, colX[i], y + (240 - n) / 2)));
      y += 270;
    }
  }
  save('intersection-variants.png', sheet(1060, y + 10, body), 1060);
}

// ---------- Chosen icons: sizes and masks ----------
{
  const sizes = [300, 180, 120, 60, 32];
  const x = [160, 500, 720, 880, 980];
  let body = label(30, 50, 'App icons (variant A) at 1024 (shown 300), 180, 120, 60, 32 px · masks at 120 px', 24, '#fff');
  let y = 90;
  for (const id of IDS) {
    body += label(30, y + 150, THEMES[id].id, 22) + (id === 'arcade' ? label(30, y + 176, 'primary', 16, '#8A90B0') : '');
    sizes.forEach((n, i) => (body += iconAt(iconSvg(THEMES[id]), n, x[i], y + (300 - n) / 2)));
    ['squircle', 'circle', 'rounded'].forEach((m, i) => {
      body += iconAt(iconSvg(THEMES[id]), 120, 1060 + i * 150, y + 90, m);
      if (id === 'arcade') body += label(1120 + i * 150, 80, m, 16, '#8A90B0', 'middle');
    });
    y += 330;
  }
  // A light wallpaper row: the icons must hold on a bright Home Screen too.
  body += `<rect x="0" y="${y}" width="1520" height="200" fill="#E9E7F2"/>` + label(30, y + 110, 'light wallpaper', 22, '#3A3C55');
  IDS.forEach((id, i) => {
    body += iconAt(iconSvg(THEMES[id]), 120, 300 + i * 180, y + 40);
    body += iconAt(iconSvg(THEMES[id]), 60, 900 + i * 110, y + 70);
    body += iconAt(iconSvg(THEMES[id]), 32, 1250 + i * 60, y + 84);
  });
  save('icons-sizes.png', sheet(1520, y + 200, body), 1520);
}

// ---------- Icons beside their game screen ----------
const caps = process.argv[2];
if (caps && IDS.every((id) => fs.existsSync(path.join(caps, `07-theme-${id}.png`)))) {
  let body = '';
  IDS.forEach((id, i) => {
    const x = 40 + i * 520;
    body += iconAt(iconSvg(THEMES[id]), 180, x, 60);
    body += label(x + 200, 140, THEMES[id].id, 30, '#fff');
    body += `<image href="${uri(fs.readFileSync(path.join(caps, `07-theme-${id}.png`)))}" x="${x}" y="280" width="440" height="956"/>`;
  });
  save('icons-with-ui.png', sheet(1600, 1280, body), 1600);
} else {
  console.log('skip icons-with-ui.png (pass a folder with 07-theme-*.png)');
}

// ---------- Android ----------
{
  let body = label(30, 50, 'Android adaptive icon (foreground in the 66 dp safe zone) · circle / squircle · monochrome', 24, '#fff');
  IDS.forEach((id, i) => {
    const t = THEMES[id];
    const composed = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">${id === 'arcade' ? adaptiveBackgroundSvg(t).replace(/<\/?svg[^>]*>/g, '') : `<rect width="1024" height="1024" fill="${t.androidBg}"/>`}<image href="${uri(png(adaptiveForegroundSvg(t), 1024))}" width="1024" height="1024"/></svg>`;
    // The launcher shows the middle 72 of 108 dp.
    const crop = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="171 171 682 682"><image href="${uri(png(composed, 1024))}" width="1024" height="1024"/></svg>`;
    body += label(30, 140 + i * 200, id, 22);
    body += iconAt(crop, 160, 200, 80 + i * 200, 'circle') + iconAt(crop, 160, 400, 80 + i * 200, 'squircle');
  });
  const mono = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="171 171 682 682"><rect x="171" y="171" width="682" height="682" fill="#3D5A4F"/><image href="${uri(png(monochromeSvg(), 1024))}" width="1024" height="1024"/></svg>`;
  body += label(640, 140, 'monochrome', 22) + iconAt(mono, 160, 640, 160, 'circle') + iconAt(mono, 48, 840, 216, 'circle');
  save('android.png', sheet(1180, 700, body), 1180);
}

// ---------- Splash frames at device pixels ----------
{
  const DEVICES = { iphone: { w: 1320, h: 2868, scale: 3 }, ipad: { w: 2064, h: 2752, scale: 2 } };
  const frames = [];
  for (const [dev, d] of Object.entries(DEVICES)) {
    const n = 120 * d.scale; // expo-splash-screen imageWidth 120 pt
    const at = (bg, t) =>
      `<svg xmlns="http://www.w3.org/2000/svg" width="${d.w}" height="${d.h}" viewBox="0 0 ${d.w} ${d.h}">${bg}<image href="${uri(png(splashMarkSvg(t), 1024))}" x="${(d.w - n) / 2}" y="${(d.h - n) / 2}" width="${n}" height="${n}"/></svg>`;
    const sky = (t) => `<defs><linearGradient id="s" x1="0" y1="0" x2="0.25" y2="1"><stop offset="0" stop-color="${t.sky[0]}"/><stop offset="0.55" stop-color="${t.sky[1]}"/><stop offset="1" stop-color="${t.sky[2]}"/></linearGradient></defs><rect width="${d.w}" height="${d.h}" fill="url(#s)"/>`;
    const list = [['native', `<rect width="${d.w}" height="${d.h}" fill="#070B16"/>`, THEMES.aurora], ...IDS.map((id) => [id, sky(THEMES[id]), THEMES[id]])];
    for (const [name, bg, t] of list) {
      const file = `splash/${dev}-${name}.png`;
      fs.writeFileSync(path.join(OUT, file), png(at(bg, t), d.w));
      frames.push({ dev, name, file, w: d.w, h: d.h });
    }
  }
  console.log('wrote design/brand/splash/*.png');
  let body = label(30, 46, 'Launch: native splash (fixed in the binary) → themed frame in the app · iPhone 6.9" and iPad 13"', 24, '#fff');
  frames.forEach((f, i) => {
    const h = 520, w = (f.w / f.h) * h;
    const x = 30 + (i % 4) * 400, y = 80 + Math.floor(i / 4) * 600;
    body += `<image href="${uri(fs.readFileSync(path.join(OUT, f.file)))}" x="${x}" y="${y}" width="${w}" height="${h}"/>` + label(x, y + h + 30, `${f.dev} · ${f.name}`, 18, '#8A90B0');
  });
  save('splash-sheet.png', sheet(1640, 1300, body), 1640);
}
