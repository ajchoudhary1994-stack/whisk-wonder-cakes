/* Wonder, the cake buddy, for Whisk & Wonder Cakes. Original code written for this site (no third-party avatar library).
 * A cake seen from slightly above, with candles whose flames flicker and blink, a gaddi topi (Himachali cap) on the left,
 * and a new flavour every 7 seconds. Dress-up follows the calendar for Himachal Pradesh: festivals (Diwali, Holi, Lohri, Baisakhi,
 * Himachal Day, Kullu Dussehra, Losar, Christmas ...) and the weather seasons (snow, blossom, sun, monsoon, autumn). Birthday mode on request.
 * API: createAvatar(el, { state, size, settleAfterMs, ariaLabel, flavorMs, theme }) -> { setState, poke, setFlavor, flavor, setTheme, setBirthday, theme, destroy }
 * Also exported: THEMES, themeForDate(date).  Test a date with ?wdate=2027-10-29 or a theme with ?wtheme=diwali in the page address.
 * YEARLY: lunar festival dates (Diwali, Holi, Dussehra ...) are listed per year in FEST below. Add next year's dates each year; without them the seasonal look shows.
 */
const NS = 'http://www.w3.org/2000/svg'
const FLAVOR_MS = 7000
let uid = 0
const reduce = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
const rnd = (a, b) => a + Math.random() * (b - a)
const pick = (a) => a[Math.floor(Math.random() * a.length)]

const FLAVORS = [
  { name: 'Strawberry',   sponge: '#F59AB3', frosting: '#FFD6E2', accent: '#E0456F' },
  { name: 'Chocolate',    sponge: '#9A6244', frosting: '#5A3324', accent: '#D9A66B' },
  { name: 'Vanilla',      sponge: '#F6E0A8', frosting: '#FFF8E8', accent: '#E3B968' },
  { name: 'Butterscotch', sponge: '#E5A64C', frosting: '#F7CF7E', accent: '#B8741A' },
  { name: 'Red Velvet',   sponge: '#C23B55', frosting: '#FFF1EA', accent: '#8E1B33' },
  { name: 'Blueberry',    sponge: '#9A88D6', frosting: '#E6DDFA', accent: '#5E4BAE' },
  { name: 'Pistachio',    sponge: '#A5CF86', frosting: '#E3F3D2', accent: '#5E9442' },
  { name: 'Mango',        sponge: '#FFB84D', frosting: '#FFE3A3', accent: '#E87F1C' },
]
const CANDLES = ['#7FD1F5', '#FFD166', '#FF8FB1']
const CX = [46, 60, 74]   // candle x positions: the cap sits on the left of the top, candles on the right

const EYES = {
  waking:    { sx: 1,    sy: 0.12, tx: 0,   ty: 0,  rl: 0,   rr: 0 },
  idle:      { sx: 1,    sy: 1,    tx: 0,   ty: 0,  rl: 0,   rr: 0 },
  happy:     { sx: 1.25, sy: 0.45, tx: 0,   ty: 1,  rl: 8,   rr: -8 },
  curious:   { sx: 1.1,  sy: 1.12, tx: 2.5, ty: -1, rl: 0,   rr: 0 },
  playful:   { sx: 1.1,  sy: 0.8,  tx: 0,   ty: -1, rl: -10, rr: 10 },
  excited:   { sx: 1.25, sy: 1.2,  tx: 0,   ty: -1, rl: 0,   rr: 0 },
  sleeping:  { sx: 1.3,  sy: 0.08, tx: 0,   ty: 3,  rl: 0,   rr: 0 },
  confused:  { sx: 0.9,  sy: 0.9,  tx: -2,  ty: 0,  rl: -14, rr: 22 },
  celebrate: { sx: 1.3,  sy: 0.45, tx: 0,   ty: 0,  rl: 10,  rr: -10 },
}
const ALIAS = { approving: 'happy', proud: 'happy', reading: 'curious', thinking: 'curious', sad: 'confused' }
const MOVE = {
  idle:      { kf: [{ transform: 'translateY(0)' }, { transform: 'translateY(-2px)' }, { transform: 'translateY(0)' }], ms: 3200 },
  happy:     { kf: [{ transform: 'translateY(0)' }, { transform: 'translateY(-4px)' }, { transform: 'translateY(0)' }], ms: 800 },
  curious:   { kf: [{ transform: 'rotate(-4deg)' }, { transform: 'rotate(4deg)' }, { transform: 'rotate(-4deg)' }], ms: 2400 },
  playful:   { kf: [{ transform: 'rotate(-6deg) scale(1.02,0.98)' }, { transform: 'rotate(6deg) scale(0.98,1.02)' }, { transform: 'rotate(-6deg) scale(1.02,0.98)' }], ms: 900 },
  excited:   { kf: [{ transform: 'translateY(0) scale(1.04,0.94)' }, { transform: 'translateY(-8px) scale(0.96,1.05)' }, { transform: 'translateY(0) scale(1.04,0.94)' }], ms: 520 },
  sleeping:  { kf: [{ transform: 'scale(1)' }, { transform: 'scale(1.03,1.02)' }, { transform: 'scale(1)' }], ms: 4200 },
  confused:  { kf: [{ transform: 'rotate(5deg)' }, { transform: 'rotate(8deg)' }, { transform: 'rotate(5deg)' }], ms: 2600 },
  celebrate: { kf: [{ transform: 'translateY(0) rotate(-5deg)' }, { transform: 'translateY(-11px) rotate(5deg)' }, { transform: 'translateY(0) rotate(-5deg)' }], ms: 640 },
  waking:    { kf: [{ transform: 'scale(0.94,0.9)' }, { transform: 'scale(1.03,1.04)' }, { transform: 'scale(1)' }], ms: 900, once: true },
}

/* ---------- Dress-up pieces (SVG strings, drawn in the 100x100 box) ---------- */
const curve = (n, f) => { let s = ''; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; s += f(11 + 78 * t, 66 + 36 * t * (1 - t), i) } return s }
const wheat = (x, h) => { let s = '<path d="M' + x + ' 92 L' + x + ' ' + (92 - h) + '" stroke="#b9902f" stroke-width="1"/>'; for (let i = 0; i < 6; i++) { const y = 92 - h + i * 4; s += '<ellipse cx="' + (x - 1.7) + '" cy="' + y + '" rx="1.1" ry="2.4" fill="#e3b23c" transform="rotate(-25 ' + (x - 1.7) + ' ' + y + ')"/><ellipse cx="' + (x + 1.7) + '" cy="' + y + '" rx="1.1" ry="2.4" fill="#e3b23c" transform="rotate(25 ' + (x + 1.7) + ' ' + y + ')"/>' } return s }
const FEATHER = '<path d="M9 -5 Q13 -14 11 -22" stroke="#2a7a4f" stroke-width=".9" fill="none"/><ellipse cx="11" cy="-23" rx="3.4" ry="4.6" fill="#1b998b"/><ellipse cx="11" cy="-23" rx="1.8" ry="2.6" fill="#2b59c3"/><circle cx="11" cy="-23.4" r="0.9" fill="#ffd166"/>'
const HATS = {
  topi: (o) => '<g transform="translate(24 23) rotate(-14)"><path d="M-12.5 -4 L-12.5 3.5 Q0 8.5 12.5 3.5 L12.5 -4 Z" fill="' + o.band + '"/><path d="M-12.5 1.2 Q0 6.2 12.5 1.2" stroke="#ffd166" stroke-width="1.5" fill="none"/><path d="M-12.5 3.4 Q0 8.4 12.5 3.4" stroke="#e8453c" stroke-width="1" fill="none"/><ellipse cx="0" cy="-4" rx="12.5" ry="4.2" fill="' + o.top + '"/><ellipse cx="0" cy="-4.4" rx="9" ry="2.4" fill="#fff" opacity=".12"/><circle cx="7" cy="-4.4" r="1.7" fill="#ff6b81"/><circle cx="7" cy="-4.4" r=".6" fill="#ffd166"/>' + (o.feather ? FEATHER : '') + '</g>',
  santa: () => '<g transform="translate(24 24) rotate(-12)"><path d="M-13 3 Q-12 -14 10 -22 Q4 -10 13 3 Z" fill="#d62839"/><rect x="-14.5" y="1" width="29" height="6.4" rx="3.2" fill="#fff"/><circle cx="10.5" cy="-22" r="3.6" fill="#fff"/></g>',
  party: (o) => '<g transform="translate(24 25) rotate(-12)"><path d="M-10 4 L2 -21 L14 4 Z" fill="' + (o.band || '#7b6cf6') + '"/><path d="M-6.6 -3 L10.6 -3 L12.4 1 L-8.4 1Z" fill="#ffd166"/><ellipse cx="2" cy="4" rx="12.5" ry="2.8" fill="#ff8fb1"/><circle cx="2" cy="-21.5" r="2.8" fill="#ffd166"/></g>',
}
const DECOR = {
  scarf: () => '<path d="M9 71 Q50 80 91 71 L91 78 Q50 87 9 78 Z" fill="#d94f4f"/><path d="M9 74.5 Q50 83.5 91 74.5" stroke="#ffd166" stroke-width="1.1" fill="none" stroke-dasharray="3 3"/><path d="M76 79 L81 93 L89 91 L85 78 Z" fill="#c23b3b"/>',
  shades: () => '<rect x="28" y="48.5" width="18" height="11.5" rx="5.5" fill="#1d1d2b" opacity=".93"/><rect x="54" y="48.5" width="18" height="11.5" rx="5.5" fill="#1d1d2b" opacity=".93"/><path d="M46 52.5 Q50 50 54 52.5" stroke="#1d1d2b" stroke-width="1.6" fill="none"/><path d="M31 51 L36 51" stroke="#fff" opacity=".5" stroke-width="1.2" stroke-linecap="round"/><path d="M57 51 L62 51" stroke="#fff" opacity=".5" stroke-width="1.2" stroke-linecap="round"/>',
  bindi: () => '<circle cx="50" cy="48.6" r="1.5" fill="#d90429"/>',
  marigold: () => '<path d="M11 66 Q50 84 89 66" stroke="#2f7d32" stroke-width="1" fill="none"/>' + curve(12, (x, y, i) => '<circle cx="' + x + '" cy="' + y + '" r="3.5" fill="' + (i % 3 === 1 ? '#ff7b00' : '#ffb703') + '"/><circle cx="' + x + '" cy="' + y + '" r="1.2" fill="#c2410c" opacity=".6"/>'),
  bunting: (c) => '<path d="M11 66 Q50 84 89 66" stroke="#6b5a50" stroke-width=".8" fill="none"/>' + curve(9, (x, y, i) => '<path d="M' + (x - 3.8) + ' ' + y + ' L' + (x + 3.8) + ' ' + y + ' L' + x + ' ' + (y + 8.5) + 'Z" fill="' + c[i % c.length] + '" stroke="#0003" stroke-width=".3"/>'),
  chunri: () => '<path d="M9 68 Q50 86 91 68" stroke="#c1121f" stroke-width="7" fill="none"/><path d="M9 68 Q50 86 91 68" stroke="#ffd166" stroke-width="1.4" stroke-dasharray="1.2 3.6" stroke-linecap="round" fill="none"/>',
  diya: () => [8, 92].map((x) => '<g transform="translate(' + x + ' 90) scale(.9)"><path d="M-7 0 Q0 8 7 0 Z" fill="#c8562a"/><path d="M-7 0 H7" stroke="#8b3a1c" stroke-width="1.2"/><path d="M0 -1 C3.6 -4 3.6 -7 0 -11 C-3.6 -7 -3.6 -4 0 -1Z" fill="url(#@f)"/></g>').join(''),
  rakhi: () => '<path d="M78 37 Q86 50 86 58" stroke="#d62839" stroke-width="1.2" fill="none"/><g transform="translate(86 64)"><circle r="6.6" fill="#ffd166"/>' + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => '<circle cx="' + (6.6 * Math.cos(i * 0.785)).toFixed(1) + '" cy="' + (6.6 * Math.sin(i * 0.785)).toFixed(1) + '" r="1.2" fill="#e8453c"/>').join('') + '<circle r="3.6" fill="#d6336c"/><circle r="1.4" fill="#fff"/></g>',
  modak: () => '<g transform="translate(91 87)"><path d="M0 -9 C4.5 -3 6.5 0 5.5 3.5 Q0 7 -5.5 3.5 C-6.5 0 -4.5 -3 0 -9Z" fill="#ffd166" stroke="#e0a100" stroke-width=".7"/><path d="M-3 -2 L0 3 M3 -2 L0 3 M0 -5 L0 3" stroke="#e0a100" stroke-width=".6" fill="none"/></g>',
  moon: () => '<path d="M88 4 A9 9 0 1 0 88 22 A11 11 0 0 1 88 4Z" fill="#ffe66d"/><path d="M80 24 l.8 2 2 .8 -2 .8 -.8 2 -.8 -2 -2 -.8 2 -.8z" fill="#ffe66d"/><path d="M96 28 l.7 1.7 1.7 .7 -1.7 .7 -.7 1.7 -.7 -1.7 -1.7 -.7 1.7 -.7z" fill="#ffe66d"/>',
  bonfire: () => '<g transform="translate(90 91)"><path d="M-9 1 L8 -3" stroke="#6b4226" stroke-width="3.2" stroke-linecap="round"/><path d="M-8 -3 L9 1" stroke="#7d4f2e" stroke-width="3.2" stroke-linecap="round"/><path d="M0 -3 C6 -9 6 -14 0 -21 C-6 -14 -6 -9 0 -3Z" fill="url(#@f)"/><path d="M0 -3 C3 -6 3 -9 0 -12 C-3 -9 -3 -6 0 -3Z" fill="#fff6d6" opacity=".85"/></g>',
  kite: () => '<g transform="translate(86 17) rotate(18)"><path d="M0 -10 L6.5 0 L0 10 L-6.5 0Z" fill="#ef476f"/><path d="M0 -10 V10 M-6.5 0 H6.5" stroke="#fff" stroke-width=".7"/></g><path d="M83 26 Q80 36 85 44 Q88 50 84 58" stroke="#6b5a50" stroke-width=".7" fill="none"/>',
  wheat: () => wheat(4, 36) + wheat(96, 30),
  balloons: () => '<path d="M91 41 Q90 28 89 17 M91 41 Q93 34 96 29" stroke="#8a7a70" stroke-width=".7" fill="none"/><ellipse cx="89" cy="12" rx="5" ry="6.3" fill="#ff5d8f"/><ellipse cx="96" cy="23" rx="4.6" ry="5.8" fill="#4cc9f0"/><path d="M86.5 9 Q87.5 7 89 7" stroke="#fff" stroke-width="1" fill="none" opacity=".6"/>',
  holi: () => [[22, 70, 6, '#ff2e93'], [70, 79, 7, '#2ec4b6'], [48, 85, 5, '#ffd60a'], [82, 64, 5, '#4361ee'], [30, 84, 4, '#7b2cbf'], [64, 40, 4, '#ff2e93'], [18, 40, 3, '#2ec4b6']].map((b) => '<circle cx="' + b[0] + '" cy="' + b[1] + '" r="' + b[2] + '" fill="' + b[3] + '" opacity=".72"/>').join(''),
  heart: () => '<path d="M24 80 C16 73 19 66 24 70.5 C29 66 32 73 24 80Z" fill="#ff4d6d"/><path d="M78 74 C73 69 75 64 78 67.5 C81 64 83 69 78 74Z" fill="#ff8fa3"/>',
}
const SH = {
  flake: (c) => ['circle', { r: rnd(0.9, 2), fill: '#fff', opacity: 0.9 }],
  drop: () => ['ellipse', { rx: 0.7, ry: 2.4, fill: '#6ec6ff', opacity: 0.85 }],
  petal: (c) => ['ellipse', { rx: 1.6, ry: 2.6, fill: pick(c) }],
  leaf: (c) => ['path', { d: 'M0 -3 Q3 0 0 3 Q-3 0 0 -3Z', fill: pick(c) }],
  heart: (c) => ['path', { d: 'M0 2.6 C-4 -.5 -2.5 -4 0 -2 C2.5 -4 4 -.5 0 2.6Z', fill: pick(c) }],
  conf: (c) => ['rect', { x: -1.2, y: -2, width: 2.4, height: 4, fill: pick(c) }],
  spark: (c) => ['path', { d: 'M0 -3.4 L.9 -.9 L3.4 0 L.9 .9 L0 3.4 L-.9 .9 L-3.4 0 L-.9 -.9Z', fill: pick(c) }],
  puff: (c) => ['circle', { r: rnd(2, 3.6), fill: pick(c), opacity: 0.55 }],
}

/* ---------- Himachal calendar ---------- */
const GREEN = '#1f7a4d', MAROON = '#8e1b33'
const GOLD = ['#ffd166', '#ffe066', '#fff2b3'], MIX = ['#ff5d8f', '#4cc9f0', '#ffd166', '#80ed99', '#b388ff']
const HP = [GREEN, MAROON, '#ffd166', '#ffffff'], TRI = ['#FF9933', '#ffffff', '#138808']
const all = [0, 1, 2, 3, 4, 5, 6, 7]
// when: 'YYYY-MM-DD..YYYY-MM-DD' (that year only: moving festivals) or 'MM-DD..MM-DD' (every year). h = hat, d = dress-up, p = falling or rising bits, fl = flavours to show.
const FEST = [
  { k: 'newyear',    n: 'New Year',      when: ['12-30..01-02'], hat: 'party', hatBand: '#c9a227', d: [], p: { s: 'conf', c: GOLD.concat(MIX), ms: 260 }, fl: [2, 4, 7], g: (y) => 'Happy New Year ' + y + '! Naya saal, naye cake ✨' },
  { k: 'christmas',  n: 'Christmas',     when: ['12-24..12-26'], hat: 'santa', d: [], p: { s: 'flake', c: ['#fff'], ms: 260 }, fl: [4, 6, 2], g: () => 'Merry Christmas! Cake ke saath Santa ka swagat 🎄' },
  { k: 'lohri',      n: 'Lohri',         when: ['01-13..01-13'], d: [['bonfire']], p: { s: 'spark', c: ['#ff9f1c', '#ffd166'], m: 'rise', x: [78, 96], y: 78, ms: 340 }, fl: [3, 1, 7], g: () => 'Lohri di lakh lakh vadhaiyan! Aag ke paas meetha cake 🔥' },
  { k: 'sankranti',  n: 'Makar Sankranti & Maghi', when: ['01-14..01-14'], d: [['kite']], p: { s: 'spark', c: GOLD, m: 'twinkle', ms: 600 }, fl: [3, 7, 0], g: () => 'Makar Sankranti aur Maghi ki shubhkamnayein! Patang udao, cake khao 🪁' },
  { k: 'statehood',  n: 'Himachal Statehood Day', when: ['01-25..01-25'], d: [['bunting', HP]], p: { s: 'conf', c: HP, ms: 420 }, fl: [6, 4, 2], g: () => 'Himachal Pradesh Statehood Day ki badhai! Jai Devbhoomi 🏔️' },
  { k: 'republic',   n: 'Republic Day',  when: ['01-26..01-26'], d: [['bunting', TRI]], p: { s: 'conf', c: TRI, ms: 380 }, fl: [3, 2, 6], g: () => 'Gantantra Diwas ki shubhkamnayein! Jai Hind 🇮🇳' },
  { k: 'losar',      n: 'Losar',         when: ['2027-02-07..2027-02-09'], d: [['bunting', ['#1e6fd9', '#ffffff', '#d62839', '#2e9e4f', '#ffd166']]], p: { s: 'spark', c: GOLD, m: 'twinkle', ms: 600 }, fl: [2, 5, 6], g: () => 'Losar Tashi Delek! Tibetan New Year ki badhai 🙏' },
  { k: 'valentine',  n: "Valentine's Day", when: ['02-12..02-14'], d: [['heart']], p: { s: 'heart', c: ['#ff4d6d', '#ff8fa3', '#ffb3c1'], m: 'rise', ms: 420 }, fl: [0, 4, 1], g: () => "Happy Valentine's Day! Pyaar ke saath ek meetha cake 💖" },
  { k: 'shivratri',  n: 'Maha Shivratri', when: ['2027-03-06..2027-03-06'], d: [['moon']], p: { s: 'spark', c: ['#ffffff', '#cfe8ff'], m: 'twinkle', ms: 520 }, fl: [2, 5], g: () => 'Har Har Mahadev! Maha Shivratri ki shubhkamnayein 🔱' },
  { k: 'eidfitr',    n: 'Eid',           when: ['2027-03-09..2027-03-10'], d: [['moon']], p: { s: 'spark', c: GOLD, m: 'twinkle', ms: 520 }, fl: [2, 3, 6], g: () => 'Eid Mubarak! Meethi Eid, meetha cake 🌙' },
  { k: 'holi',       n: 'Holi',          when: ['2027-03-21..2027-03-23'], d: [['holi']], p: { s: 'puff', c: ['#ff2e93', '#ffd60a', '#2ec4b6', '#4361ee', '#7b2cbf'], ms: 300 }, fl: [0, 5, 6, 7], g: () => 'Holi hai! Bura na mano, cake khao 🎨' },
  { k: 'himachalday', n: 'Himachal Day', when: ['04-15..04-15'], d: [['bunting', HP]], p: { s: 'conf', c: HP, ms: 420 }, fl: [6, 4, 2], g: () => 'Himachal Diwas ki badhai! Pahadon ki shaan, apna Himachal 🏔️' },
  { k: 'baisakhi',   n: 'Baisakhi',      when: ['04-13..04-14'], d: [['wheat']], p: { s: 'spark', c: GOLD, m: 'twinkle', ms: 560 }, fl: [3, 7, 2], g: () => 'Baisakhi di lakh lakh vadhaiyan! Fasal ka tyohar 🌾' },
  { k: 'chaitranav', n: 'Chaitra Navratri', when: ['2027-04-07..2027-04-14'], d: [['chunri'], ['bindi']], p: { s: 'spark', c: GOLD, m: 'twinkle', ms: 520 }, fl: [4, 3, 7], g: () => 'Jai Mata Di! Navratri ki shubhkamnayein 🙏' },
  { k: 'eidadha',    n: 'Eid al-Adha',   when: ['2027-05-16..2027-05-17'], d: [['moon']], p: { s: 'spark', c: GOLD, m: 'twinkle', ms: 520 }, fl: [2, 3, 6], g: () => 'Eid al-Adha Mubarak! 🌙' },
  { k: 'mothers',    n: "Mother's Day",  when: ['@mothers'], d: [['heart']], p: { s: 'heart', c: ['#ff4d6d', '#ff8fa3', '#ffd6e0'], m: 'rise', ms: 480 }, fl: [0, 2, 4], g: () => "Happy Mother's Day! Maa ke liye ek pyaara cake 💐" },
  { k: 'independence', n: 'Independence Day', when: ['08-14..08-15'], d: [['bunting', TRI]], p: { s: 'conf', c: TRI, ms: 380 }, fl: [3, 2, 6], g: () => 'Swatantrata Diwas ki shubhkamnayein! Jai Hind 🇮🇳' },
  { k: 'rakhi',      n: 'Raksha Bandhan', when: ['2027-08-16..2027-08-17'], d: [['rakhi']], p: { s: 'heart', c: ['#ff4d6d', '#ffb3c1'], m: 'rise', ms: 520 }, fl: [0, 3, 7], g: () => 'Raksha Bandhan ki shubhkamnayein! Bhai-behen ka pyaar, meetha cake 🎀' },
  { k: 'janmashtami', n: 'Janmashtami',  when: ['2027-08-24..2027-08-25'], feather: true, d: [], p: { s: 'spark', c: ['#ffd166', '#74c0fc', '#9be7a5'], m: 'twinkle', ms: 520 }, fl: [5, 2, 3], g: () => 'Jai Shri Krishna! Janmashtami ki badhai 🪈' },
  { k: 'ganesh',     n: 'Ganesh Chaturthi', when: ['2027-09-03..2027-09-05'], d: [['marigold'], ['modak']], p: { s: 'petal', c: ['#ffb703', '#ff7b00'], ms: 520 }, fl: [3, 7, 2], g: () => 'Ganpati Bappa Morya! Modak ke saath cake bhi 🙏' },
  { k: 'sair',       n: 'Sair',          when: ['09-16..09-17'], d: [['wheat'], ['marigold']], p: { s: 'leaf', c: ['#e9c46a', '#f4a261'], ms: 600 }, fl: [3, 7, 6], g: () => 'Sair ki lakh lakh badhai! Himachal ki fasal ka tyohar 🌾' },
  { k: 'sharadnav',  n: 'Navratri',      when: ['2027-09-30..2027-10-08'], d: [['chunri'], ['bindi']], p: { s: 'spark', c: GOLD, m: 'twinkle', ms: 520 }, fl: [4, 3, 7], g: () => 'Jai Mata Di! Navratri ki shubhkamnayein 🙏' },
  { k: 'dussehra',   n: 'Dussehra',      when: ['2027-10-09..2027-10-09'], d: [['marigold']], p: { s: 'spark', c: GOLD, m: 'twinkle', ms: 480 }, fl: [3, 7, 4], g: () => 'Dussehra ki shubhkamnayein! Burai par achhai ki jeet 🏹' },
  { k: 'kullu',      n: 'Kullu Dussehra', when: ['2027-10-10..2027-10-15'], d: [['marigold']], p: { s: 'spark', c: GOLD, m: 'twinkle', ms: 480 }, fl: [3, 7, 6], g: () => 'Kullu Dussehra ki badhai! Devi-devtaon ka mela 🎉' },
  { k: 'karwa',      n: 'Karwa Chauth',  when: ['2027-10-18..2027-10-18'], d: [['moon'], ['bindi']], p: { s: 'spark', c: GOLD, m: 'twinkle', ms: 520 }, fl: [4, 0], g: () => 'Karwa Chauth ki shubhkamnayein! Chand nikalne ka intezaar 🌙' },
  { k: 'diwali',     n: 'Diwali',        when: ['2027-10-27..2027-10-31'], d: [['diya']], p: { s: 'spark', c: GOLD, m: 'twinkle', ms: 300 }, fl: [3, 7, 1], g: () => 'Shubh Deepawali! Diye jalaiye, cake khaiye 🪔' },
  { k: 'gurunanak',  n: 'Guru Nanak Jayanti', when: ['2027-11-14..2027-11-14'], d: [['diya']], p: { s: 'spark', c: GOLD, m: 'twinkle', ms: 480 }, fl: [3, 2, 7], g: () => 'Guru Nanak Jayanti di lakh lakh vadhaiyan 🙏' },
  { k: 'children',   n: "Children's Day", when: ['11-14..11-14'], d: [['balloons']], p: { s: 'conf', c: MIX, ms: 300 }, fl: [0, 1, 7], g: () => "Happy Children's Day! Bachchon ke liye cake time 🎈" },
]
// weather seasons for Palampur and the Kangra hills
const SEASONS = [
  { k: 'winter',  n: 'Winter',  months: [12, 1, 2], d: [['scarf']], p: { s: 'flake', c: ['#fff'], ms: 420 }, fl: [1, 4, 3], g: ['Thand mein garm chai ke saath cake?', 'Barf giri hai pahadon par, cake ka mausam hai ❄️'] },
  { k: 'spring',  n: 'Spring',  months: [3, 4],     d: [], p: { s: 'petal', c: ['#ffb3c7', '#ffffff', '#ff8fab'], ms: 600 }, fl: [0, 6, 5], g: ['Phoolon ka mausam, cake ka mausam 🌸', 'Buransh khil gaye, cake bhi taiyaar hai'] },
  { k: 'summer',  n: 'Summer',  months: [5, 6],     d: [['shades']], p: null, fl: [7, 0, 2], g: ['Garmi mein thanda cake, mast! 😎', 'Dhoop tez hai, cake ko fridge se bachaiye'] },
  { k: 'monsoon', n: 'Monsoon', months: [7, 8, 9],  d: [], p: { s: 'drop', c: ['#6ec6ff'], ms: 190, d: [900, 1400] }, fl: [1, 3, 5], g: ['Baarish mein chai aur cake ka combo ☔', 'Pahadon mein baarish, ghar baithe cake mangaiye'] },
  { k: 'autumn',  n: 'Autumn',  months: [10, 11],   d: [], p: { s: 'leaf', c: ['#e76f51', '#f4a261', '#c8553d', '#e9c46a'], ms: 700 }, fl: [3, 7, 1], g: ['Patjhad ka mausam, cake ka mausam 🍂', 'Sardi aane wali hai, meetha cake taiyaar rakhiye'] },
]
const BIRTHDAY = { k: 'birthday', n: 'Birthday', hat: 'party', d: [['balloons']], p: { s: 'conf', c: MIX, ms: 240 }, fl: all, g: () => 'Happy Birthday! 🎂🎉' }

const pad = (n) => (n < 10 ? '0' : '') + n
const isoOf = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
function motherDay(y) { const d = new Date(y, 4, 1); return new Date(y, 4, 1 + ((7 - d.getDay()) % 7) + 7) }
function inWhen(w, d) {
  const iso = isoOf(d), md = iso.slice(5)
  if (w === '@mothers') { const m = motherDay(d.getFullYear()); const s = new Date(m); s.setDate(m.getDate() - 1); return iso >= isoOf(s) && iso <= isoOf(m) }
  const [a, b] = w.split('..')
  if (a.length === 10) return iso >= a && iso <= b
  return a <= b ? md >= a && md <= b : md >= a || md <= b
}
const view = (f, d) => {
  const y = d.getFullYear() + (d.getMonth() === 11 ? 1 : 0)
  return { key: f.k, name: f.n, greeting: Array.isArray(f.g) ? pick(f.g) : f.g(y), lines: Array.isArray(f.g) ? f.g : [f.g(y)], def: f }
}
export const THEMES = FEST.concat(SEASONS, [BIRTHDAY]).map((t) => ({ key: t.k, name: t.n }))
export function themeForDate(date, forceKey) {
  const d = date || new Date()
  if (forceKey) { const f = FEST.concat(SEASONS, [BIRTHDAY]).find((t) => t.k === forceKey); if (f) return view(f, d) }
  const f = FEST.find((t) => t.when.some((w) => inWhen(w, d)))
  if (f) return view(f, d)
  const m = d.getMonth() + 1
  return view(SEASONS.find((s) => s.months.includes(m)) || SEASONS[0], d)
}

function mk(tag, attrs, parent) {
  const e = document.createElementNS(NS, tag)
  for (const k in attrs) e.setAttribute(k, attrs[k])
  if (parent) parent.appendChild(e)
  return e
}

export function createAvatar(el, opts) {
  opts = opts || {}
  const id = 'wwav' + (++uid)
  const label = opts.ariaLabel || 'Wonder the cake buddy'
  const eyeColor = '#3A211E'
  const q = (typeof location !== 'undefined' && new URLSearchParams(location.search)) || new URLSearchParams('')
  const qd = q.get('wdate') && /^\d{4}-\d{2}-\d{2}$/.test(q.get('wdate')) ? new Date(q.get('wdate') + 'T12:00:00') : null

  const svg = mk('svg', { viewBox: '0 0 100 100', role: 'img', 'aria-label': label }, el)
  svg.style.cssText = 'width:' + (opts.size || '100%') + ';height:' + (opts.size || '100%') + ';display:block;overflow:visible'
  const defs = mk('defs', {}, svg)
  const shine = mk('linearGradient', { id: id + 's', x1: '0', y1: '0', x2: '1', y2: '0' }, defs)
  mk('stop', { offset: '0', 'stop-color': '#ffffff', 'stop-opacity': '0.38' }, shine)
  mk('stop', { offset: '0.5', 'stop-color': '#ffffff', 'stop-opacity': '0' }, shine)
  mk('stop', { offset: '1', 'stop-color': '#000000', 'stop-opacity': '0.12' }, shine)
  const fl = mk('linearGradient', { id: id + 'f', x1: '0', y1: '1', x2: '0', y2: '0' }, defs)
  mk('stop', { offset: '0', 'stop-color': '#ff9f1c' }, fl)
  mk('stop', { offset: '1', 'stop-color': '#ffe66d' }, fl)

  const poke = mk('g', {}, svg)   // one-off gestures (bounce, spin)
  const body = mk('g', {}, poke)  // looping state motion
  for (const g of [poke, body]) { g.style.transformOrigin = '50px 58px'; g.style.transformBox = 'view-box' }
  const fxg = mk('g', { 'aria-hidden': 'true' }, svg)   // falling snow, petals, confetti ...
  fxg.style.pointerEvents = 'none'

  mk('ellipse', { cx: 50, cy: 93, rx: 44, ry: 4.5, fill: '#4B2E2B', opacity: '0.16' }, body)
  const tr = reduce() ? 'none' : 'fill 1s ease'
  const parts = []
  const add = (tag, attrs, key) => { const e = mk(tag, attrs, body); e.style.transition = tr; e.dataset.k = key; parts.push(e); return e }

  // Cake body, filling line, shine; frosting side, drips and a top surface seen from slightly above
  add('rect', { x: 9, y: 34, width: 82, height: 57, rx: 13 }, 'sponge')
  add('rect', { x: 9, y: 76, width: 82, height: 4 }, 'accent').setAttribute('opacity', '0.55')
  mk('rect', { x: 9, y: 34, width: 82, height: 57, rx: 13, fill: 'url(#' + id + 's)' }, body)
  add('rect', { x: 8, y: 32, width: 84, height: 13, rx: 6.5 }, 'frosting')
  for (const [x, h] of [[15, 16], [29, 8], [71, 9], [81, 17]]) add('rect', { x, y: 40, width: 8, height: h + 2, rx: 4 }, 'frosting')
  add('ellipse', { cx: 50, cy: 32.5, rx: 42, ry: 8.5 }, 'frosting')
  mk('ellipse', { cx: 50, cy: 32.5, rx: 42, ry: 8.5, fill: '#fff', opacity: '0.3' }, body)
  mk('ellipse', { cx: 50, cy: 32.5, rx: 42, ry: 8.5, fill: 'none', stroke: '#fff', 'stroke-opacity': '0.5', 'stroke-width': '0.7' }, body)
  for (const [x, y, r] of [[40, 28, 1.4], [53, 36, 1.5], [67, 28, 1.4], [82, 34, 1.5], [60, 37, 1.2], [44, 36, 1.2]]) add('circle', { cx: x, cy: y, r }, 'accent')

  // Candles and flames
  const flames = mk('g', {}, body)
  flames.style.transition = reduce() ? 'none' : 'opacity .5s ease'
  const flameEls = []
  CX.forEach((cx, i) => {
    mk('rect', { x: cx - 2.6, y: 14, width: 5.2, height: 19, rx: 1.6, fill: CANDLES[i] }, body)
    mk('rect', { x: cx - 2.6, y: 14, width: 1.8, height: 19, rx: 0.9, fill: '#ffffff', opacity: '0.45' }, body)
    mk('line', { x1: cx, y1: 14, x2: cx, y2: 10.5, stroke: '#4B2E2B', 'stroke-width': 1, 'stroke-linecap': 'round' }, body)
    const f = mk('g', {}, flames)
    f.style.transformBox = 'fill-box'; f.style.transformOrigin = 'center bottom'
    mk('circle', { cx, cy: 6.5, r: 5.5, fill: '#ffd166', opacity: '0.28' }, f)
    mk('path', { d: 'M' + cx + ',0 C' + (cx + 3.6) + ',3.5 ' + (cx + 4) + ',6.6 ' + cx + ',10 C' + (cx - 4) + ',6.6 ' + (cx - 3.6) + ',3.5 ' + cx + ',0 Z', fill: 'url(#' + id + 'f)' }, f)
    mk('ellipse', { cx, cy: 7.6, rx: 1.3, ry: 2, fill: '#fff6d6', opacity: '0.9' }, f)
    flameEls.push(f)
  })

  // Face
  mk('ellipse', { cx: 25, cy: 62, rx: 6, ry: 4, fill: '#ff8fae', opacity: '0.4' }, body)
  mk('ellipse', { cx: 75, cy: 62, rx: 6, ry: 4, fill: '#ff8fae', opacity: '0.4' }, body)
  const blink = mk('g', {}, body)
  blink.style.transformOrigin = '50px 55px'; blink.style.transformBox = 'view-box'
  const mkEye = (cx) => {
    const g = mk('g', {}, blink)
    g.style.transformBox = 'fill-box'; g.style.transformOrigin = 'center'
    g.style.transition = reduce() ? 'none' : 'transform .25s ease'
    mk('ellipse', { cx, cy: 55, rx: 3.4, ry: 6.5, fill: eyeColor }, g)
    mk('circle', { cx: cx + 1, cy: 52.4, r: 1.2, fill: '#ffffff', opacity: '0.9' }, g)
    return g
  }
  const eyeL = mkEye(37.5), eyeR = mkEye(62.5)
  const decoG = mk('g', {}, body)   // garlands, scarf, diyas ...
  const hatG = mk('g', {}, body)    // gaddi topi, santa hat, party hat

  let state = null, anim = null, blinkTimer = null, settleTimer = null, flavorTimer = null, fxTimer = null, dead = false, fi = 0
  let base = themeForDate(qd || new Date(), q.get('wtheme') || opts.theme), cur = base, flavList = all
  const flameAnims = []

  function setFlavor(i) {
    fi = ((i % FLAVORS.length) + FLAVORS.length) % FLAVORS.length
    const f = FLAVORS[fi]
    for (const p of parts) p.style.fill = f[p.dataset.k]
    svg.setAttribute('aria-label', label + ' (' + f.name + (cur ? ', ' + cur.name : '') + ')')
  }
  const nextFlavor = () => { const k = flavList.indexOf(fi); return flavList[(k + 1) % flavList.length] }

  function emit(p) {
    if (dead || document.hidden || fxg.childNodes.length > 16) return
    const [tag, at] = SH[p.s](p.c), e = mk(tag, at, fxg)
    let x, y, dx = 0, dy, dur, kf
    if (p.m === 'twinkle') {
      x = rnd(8, 92); y = rnd(8, 82); dur = rnd(900, 1500)
      kf = [{ transform: 'translate(' + x + 'px,' + y + 'px) scale(0)', opacity: 0 }, { transform: 'translate(' + x + 'px,' + y + 'px) scale(1.3)', opacity: 1, offset: 0.5 }, { transform: 'translate(' + x + 'px,' + (y - 4) + 'px) scale(0)', opacity: 0 }]
    } else if (p.m === 'rise') {
      x = p.x ? rnd(p.x[0], p.x[1]) : rnd(15, 85); y = p.y || 88; dx = rnd(-8, 8); dy = -rnd(35, 60); dur = rnd(1600, 2400)
      kf = [{ transform: 'translate(' + x + 'px,' + y + 'px) scale(.6)', opacity: 1 }, { transform: 'translate(' + (x + dx) + 'px,' + (y + dy) + 'px) scale(1.1)', opacity: 0 }]
    } else {
      x = rnd(4, 96); y = -4; dx = rnd(-12, 12); dy = 102; dur = rnd(p.d ? p.d[0] : 3200, p.d ? p.d[1] : 4800)
      kf = [{ transform: 'translate(' + x + 'px,' + y + 'px) rotate(0deg)', opacity: 1 }, { transform: 'translate(' + (x + dx) + 'px,' + (y + dy) + 'px) rotate(' + Math.round(rnd(-200, 200)) + 'deg)', opacity: 0.9 }]
    }
    e.animate(kf, { duration: dur, easing: p.m === 'rise' ? 'ease-out' : 'linear' }).finished.then(() => e.remove(), () => e.remove())
  }

  function dress(t) {
    cur = t
    const f = t.def
    const hat = f.hat || 'topi'
    hatG.innerHTML = HATS[hat]({ band: hat === 'party' ? f.hatBand : GREEN, top: MAROON, feather: f.feather })
    decoG.innerHTML = (f.d || []).map(([k, a]) => DECOR[k](a).replace(/@/g, id)).join('')
    clearInterval(fxTimer); fxG_clear()
    if (f.p && !reduce() && SH[f.p.s]) fxTimer = setInterval(() => emit(f.p), f.p.ms)
    // a festival dress-up also gets a light seasonal sprinkle when it has no bits of its own
    flavList = f.fl || all
    if (flavList.indexOf(fi) < 0) setFlavor(flavList[0]); else setFlavor(fi)
  }
  function fxG_clear() { while (fxg.firstChild) fxg.removeChild(fxg.firstChild) }

  function pose(name) {
    const p = EYES[name] || EYES.idle
    eyeL.style.transform = 'translate(' + p.tx + 'px,' + p.ty + 'px) rotate(' + p.rl + 'deg) scale(' + p.sx + ',' + p.sy + ')'
    eyeR.style.transform = 'translate(' + p.tx + 'px,' + p.ty + 'px) rotate(' + p.rr + 'deg) scale(' + p.sx + ',' + p.sy + ')'
  }
  function move(name) {
    if (anim) { anim.cancel(); anim = null }
    const m = MOVE[name]
    if (!m || reduce() || !body.animate) return
    anim = body.animate(m.kf, { duration: m.ms, iterations: m.once ? 1 : Infinity, easing: 'ease-in-out', fill: m.once ? 'forwards' : 'none' })
  }
  function setState(name) {
    name = ALIAS[name] || name
    if (dead || !EYES[name]) return
    state = name; pose(name); move(name)
    flames.style.opacity = name === 'sleeping' ? '0' : '1'   // candles go out while Wonder sleeps
  }
  function doBlink() {
    if (dead) return
    if (state !== 'sleeping' && state !== 'waking' && !reduce() && blink.animate) {
      blink.animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(0.08)' }, { transform: 'scaleY(1)' }], { duration: 170 })
    }
    blinkTimer = setTimeout(doBlink, 2200 + Math.random() * 3200)
  }
  function doPoke(kind, times) {
    if (dead || reduce() || !poke.animate) return
    const n = Math.max(1, times || 1)
    if (kind === 'spin') poke.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], { duration: 650, iterations: n, easing: 'ease-in-out' })
    else poke.animate([{ transform: 'translateY(0) scale(1,1)' }, { transform: 'translateY(-14px) scale(0.96,1.06)' }, { transform: 'translateY(0) scale(1.06,0.94)' }, { transform: 'translateY(0) scale(1,1)' }], { duration: 520, iterations: n, easing: 'ease-out' })
  }

  // Candle flames flicker and blink, each a little out of step with the others.
  if (!reduce()) {
    flameEls.forEach((f, i) => {
      if (!f.animate) return
      flameAnims.push(f.animate(
        [{ opacity: 1, transform: 'scale(1,1)' }, { opacity: 0.35, transform: 'scale(0.82,1.12)' }, { opacity: 1, transform: 'scale(1.06,0.96)' }, { opacity: 1, transform: 'scale(1,1)' }],
        { duration: 1300 + i * 330, iterations: Infinity, easing: 'ease-in-out', delay: i * 260 }))
    })
  }

  dress(base)
  setFlavor(0)
  setState(opts.state || 'idle')
  blinkTimer = setTimeout(doBlink, 1800)
  if (opts.state === 'waking') settleTimer = setTimeout(() => { if (state === 'waking') setState('idle') }, opts.settleAfterMs || 1500)
  flavorTimer = setInterval(() => { if (!document.hidden) setFlavor(nextFlavor()) }, opts.flavorMs || FLAVOR_MS)

  return {
    setState,
    poke: doPoke,
    setFlavor,
    flavor() { return FLAVORS[fi].name },
    // Switch the dress-up by key ('diwali', 'winter' ...), or null to go back to today's look.
    setTheme(key) { if (dead) return; base = themeForDate(qd || new Date(), key || q.get('wtheme') || opts.theme); dress(base) },
    // Birthday mode: pass the person's name (or '' for no name), or null to switch it off.
    setBirthday(name) {
      if (dead) return
      if (name === null || name === undefined) { dress(base); return }
      const t = { key: 'birthday', name: 'Birthday', def: BIRTHDAY, lines: [], greeting: '' }
      t.greeting = 'Happy Birthday' + (name ? ' ' + name : '') + '! 🎂🎉'; t.lines = [t.greeting]
      dress(t)
    },
    theme() { return { key: cur.key, name: cur.name, greeting: cur.greeting, lines: cur.lines, base: base.key } },
    destroy() {
      dead = true
      clearTimeout(blinkTimer); clearTimeout(settleTimer); clearInterval(flavorTimer); clearInterval(fxTimer)
      if (anim) anim.cancel()
      flameAnims.forEach((a) => a.cancel())
      svg.remove()
    },
  }
}
