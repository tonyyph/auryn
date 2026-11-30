// Auryn daily challenge landing page: /c/<YYYY-MM-DD>?s=<score>&t=<top tile>
//
// A friend shared their daily result. This page shows the score to beat, opens the app on that
// challenge (auryn://challenge?...), or points to the store for anyone without the app. The
// title and description are rendered per link so message previews say what the challenge is.
// Everything shown comes from validated numbers; nothing from the URL is echoed raw.

const SITE = 'https://auryn-app.vercel.app';
const EPOCH = Date.UTC(2026, 10, 28); // Daily #1 = 2026-11-28, same as the app.
const STORE = process.env.APP_STORE_URL || '';

const T = {
  en: {
    lang: 'en',
    title: (s, n) => `Beat ${s} on Auryn Daily #${n}`,
    desc: 'Same board for everyone. How high can you merge?',
    eyebrow: 'FRIEND CHALLENGE',
    h1: (n) => `Daily challenge #${n}`,
    lede: (s, top) => `Your friend scored <b>${s}</b> and reached the <b>${top}</b> tile. Same board, same new tiles. Can you beat it?`,
    score: 'Score to beat',
    top: 'Top tile',
    open: 'Accept in Auryn',
    get: 'Get Auryn',
    soon: 'Auryn is coming soon to the App Store.',
    about: 'What is Auryn?',
    note: 'One run a day, no undo. The challenge is open until midnight.',
  },
  vi: {
    lang: 'vi',
    title: (s, n) => `Vượt ${s} điểm ở thử thách Auryn #${n}`,
    desc: 'Cùng một bàn cờ cho mọi người. Bạn ghép được tới đâu?',
    eyebrow: 'THÁCH ĐẤU TỪ BẠN BÈ',
    h1: (n) => `Thử thách ngày #${n}`,
    lede: (s, top) => `Bạn của bạn ghi <b>${s}</b> điểm và lên tới ô <b>${top}</b>. Cùng bàn cờ, cùng ô mới. Bạn vượt được không?`,
    score: 'Điểm cần vượt',
    top: 'Ô cao nhất',
    open: 'Nhận thách đấu trong Auryn',
    get: 'Tải Auryn',
    soon: 'Auryn sắp có mặt trên App Store.',
    about: 'Auryn là gì?',
    note: 'Mỗi ngày một ván, không hoàn tác. Thử thách mở tới nửa đêm.',
  },
};

function parse(q) {
  const d = typeof q.d === 'string' ? q.d : '';
  const s = typeof q.s === 'string' ? q.s : '';
  const t = typeof q.t === 'string' ? q.t : '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || !/^\d{1,8}$/.test(s) || !/^\d{1,6}$/.test(t)) return null;
  const ms = Date.parse(`${d}T00:00:00Z`);
  const day = Math.round((ms - EPOCH) / 86400000) + 1;
  const score = Number(s);
  const top = Number(t);
  if (Number.isNaN(ms) || day < 1 || score > 10_000_000 || top < 2 || top > 131072 || (top & (top - 1)) !== 0) return null;
  return { d, day, score, top };
}

const fmt = (n, lang) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, lang === 'vi' ? '.' : ',');

/** Tile colour family, matching the app's share grid: blue, green, violet, gold, beyond. */
function tile(v) {
  if (v <= 16) return ['#7FB8FF', '#3F7BEA', '#0B1E4A'];
  if (v <= 128) return ['#7BF0C4', '#22B98A', '#06321F'];
  if (v <= 1024) return ['#C9A4FF', '#7B4FE0', '#FFFFFF'];
  if (v === 2048) return ['#FFE38A', '#F2B230', '#3A2400'];
  return ['#FFB27A', '#F0652E', '#FFFFFF'];
}

function page(c, t) {
  const s = fmt(c.score, t.lang);
  const top = fmt(c.top, t.lang);
  const title = t.title(s, c.day);
  const app = `auryn://challenge?d=${c.d}&s=${c.score}&t=${c.top}`;
  const [hi, lo, ink] = tile(c.top);
  const og = `${SITE}/assets/brand/og-${t.lang}.png`;
  const get = STORE
    ? `<a class="btn ghost" href="${STORE}">${t.get}</a>`
    : `<p class="soon">${t.soon} <a href="${SITE}${t.lang === 'vi' ? '/vi' : ''}">${t.about}</a></p>`;
  return `<!doctype html>
<html lang="${t.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${t.desc}">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#070B16">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Auryn">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${t.desc}">
<meta property="og:image" content="${og}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${t.desc}">
<meta name="twitter:image" content="${og}">
<link rel="icon" href="${SITE}/assets/brand/favicon.png">
<link rel="apple-touch-icon" href="${SITE}/assets/brand/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Manrope:wght@500;700;800&family=Rowdies:wght@700&display=swap" rel="stylesheet">
<style>
  :root { --ink:#070B16; --mint:#35D8AC; --mint-hi:#91F4DA; --violet:#9272E8; --text:#EEF2FF; --muted:#AEB8D6; }
  * { box-sizing: border-box; }
  html, body { margin: 0; min-height: 100%; }
  body {
    background: radial-gradient(120% 80% at 20% 0%, #3B2A8C 0%, transparent 60%),
      radial-gradient(90% 70% at 90% 20%, #0E6E6A 0%, transparent 55%), var(--ink);
    color: var(--text); font: 500 16px/1.5 Manrope, system-ui, sans-serif;
    display: flex; align-items: center; justify-content: center;
    padding: max(24px, env(safe-area-inset-top)) 16px max(24px, env(safe-area-inset-bottom));
  }
  main { width: 100%; max-width: 420px; text-align: center; }
  .brand { font: 700 22px Rowdies, Manrope, sans-serif; letter-spacing: .5px; color: var(--mint-hi); margin-bottom: 18px; }
  .sticker { display: inline-block; transform: rotate(-3deg); background: var(--violet); color: #fff; font: 800 12px Manrope; letter-spacing: 1.4px; padding: 6px 12px; border-radius: 10px; border: 2.5px solid #0B0820; box-shadow: 0 3px 0 #0B0820; }
  h1 { font: 700 30px/1.15 Rowdies, Manrope, sans-serif; margin: 14px 0 8px; }
  .lede { color: var(--muted); margin: 0 auto 22px; max-width: 34ch; }
  .lede b { color: var(--text); }
  .card { display: flex; gap: 16px; align-items: center; justify-content: center; background: rgba(13,22,41,.75); border: 2.5px solid #0B0820; border-radius: 22px; padding: 18px; box-shadow: 0 5px 0 #0B0820; margin-bottom: 22px; }
  .tile { width: 92px; height: 92px; border-radius: 18px; display: grid; place-items: center; font: 700 ${c.top >= 1024 ? 26 : 32}px Rowdies, sans-serif; color: ${ink}; background: linear-gradient(180deg, ${hi}, ${lo}); border: 3px solid #0B0820; box-shadow: 0 5px 0 #0B0820; flex: none; }
  .stat { text-align: left; }
  .stat small { display: block; color: var(--muted); font: 800 11px Manrope; letter-spacing: 1.2px; text-transform: uppercase; }
  .stat strong { display: block; font: 700 32px/1.1 Rowdies, sans-serif; font-variant-numeric: tabular-nums; }
  .btn { display: block; width: 100%; padding: 16px 20px; border-radius: 18px; font: 800 17px Manrope; text-decoration: none; border: 3px solid #0B0820; box-shadow: 0 6px 0 #0B0820; margin-bottom: 14px; }
  .btn:active { transform: translateY(4px); box-shadow: 0 2px 0 #0B0820; }
  .primary { background: linear-gradient(180deg, var(--mint-hi), var(--mint)); color: #04221A; }
  .ghost { background: rgba(255,255,255,.08); color: var(--text); }
  .soon { color: var(--muted); font-size: 14px; }
  .soon a, .note a { color: var(--mint-hi); }
  .note { color: var(--muted); font-size: 13px; margin-top: 18px; }
  :focus-visible { outline: 3px solid var(--mint-hi); outline-offset: 3px; }
</style>
</head>
<body>
<main>
  <div class="brand">Auryn</div>
  <span class="sticker">${t.eyebrow}</span>
  <h1>${t.h1(c.day)}</h1>
  <p class="lede">${t.lede(s, top)}</p>
  <div class="card" role="group" aria-label="${t.score}: ${s}. ${t.top}: ${top}">
    <div class="tile" aria-hidden="true">${top}</div>
    <div class="stat"><small>${t.score}</small><strong>${s}</strong></div>
  </div>
  <a class="btn primary" href="${app}">${t.open}</a>
  ${get}
  <p class="note">${t.note}</p>
</main>
</body>
</html>`;
}

export default function handler(req, res) {
  const c = parse(req.query || {});
  if (!c) {
    res.statusCode = 302;
    res.setHeader('Location', SITE);
    return res.end();
  }
  const lang = /(^|,)\s*vi\b/i.test(String(req.headers['accept-language'] || '')) ? 'vi' : 'en';
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=86400');
  res.setHeader('Vary', 'Accept-Language');
  res.end(page(c, T[lang]));
}
