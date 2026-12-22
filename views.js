// Small pieces of artwork and page helpers shared by every screen
const stage = document.getElementById('stage');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let uid = 0, session = 0;
const euro = (n) => (n >= 1000 ? '€' + (n / 1000).toFixed(2).replace(/0$/, '') + 'B' : '€' + n + 'M');
const pct = (n) => Math.round(n * 100) + '%';
// Waits, but never comes back if the player has left for another game
const wait = (ms) => { const s = session; return new Promise((go) => setTimeout(() => s === session && go(), calm.matches ? Math.min(ms, 500) : ms)); };

// Computers show a 1440 by 900 stage, scaled to fit. On a phone that would be tiny, so normal pages
// fill the screen at a readable size instead. The first person scenes always keep their shape.
const root = document.documentElement, safe = document.createElement('div');
safe.id = 'safe'; document.body.append(safe);
const scenery = document.createElement('div');
scenery.id = 'scenery'; stage.before(scenery);
const sceneScale = () => { const b = safe.getBoundingClientRect(); return Math.min(b.width / 1440, b.height / 900); };
function fit() {
  if (document.activeElement?.tagName === 'INPUT' && root.classList.contains('phone')) return; // the keyboard is open
  const { left, top, width, height } = safe.getBoundingClientRect(), small = Math.min(width, height) < 560;
  const all = Math.min(width / 1440, height / 900);
  scenery.style.transform = `translate(${left + (width - 1440 * all) / 2}px, ${top + (height - 900 * all) / 2}px) scale(${all})`;
  scenery.className = stage.className; root.classList.toggle('shooting', !!stage.querySelector('#fp'));
  const scene = !!stage.querySelector('#fp, .event'), pitch = !scene && !!stage.querySelector('#pitch'), phone = small && !scene;
  for (const [name, on] of Object.entries({ small, phone, pitch: phone && pitch, upright: height > width })) root.classList.toggle(name, on);
  const desk = !phone && !scene && !!stage.querySelector('#pitch'), base = desk ? 1160 : 1440;
  root.classList.toggle('desk', desk);
  const [w, h] = !phone ? [base, 900] : pitch ? [1150, 552] : [900, 470], k = Math.min(width / w, height / h);
  // Menus and the board take the whole screen: the stage grows to the screen's shape, and fixed layouts sit in the middle of it
  const grow = phone || !scene, W = grow ? width / k : base, H = grow ? height / k : 900;
  stage.style.setProperty('--ox', phone || !grow ? '0px' : (W - base) / 2 + 'px'); stage.style.setProperty('--oy', phone || !grow ? '0px' : (H - 900) / 2 + 'px');
  if (desk && boardE !== -1 && wideE() !== boardE && typeof refreshStadium === 'function') setTimeout(refreshStadium);
  Object.assign(stage.style, { width: W + 'px', height: H + 'px', transform: `translate(${left + (width - W * k) / 2}px, ${top + (height - H * k) / 2}px) scale(${k})` });
}
// The stadium for both shot views is built once per match and waits behind the board, so switching to a shot is instant
let built = '', sharp = 1;
function buildScenery() {
  // Both shot views are drawn in paper 3D on a canvas now, so all that is left here is the teams' colours for the crowd on the board
  const key = JSON.stringify([stage.classList.contains('night'), G.teams.map((T) => [T.kit, T.badge])]);
  if (key === built) return;
  built = key; paintTeams(G.teams); scenery.innerHTML = ''; setScene('');
  G.teams.forEach((T) => crestSprite(T.badge)); // load the crests for the banners early
}
// Moves one of the two sets the same way as the things in front of it
function moveSet(id, move, ox, oy, down = 0) { document.getElementById(id).style.transform = `translate(${ox}px,${oy}px) ${move} translate(${-ox}px,${down - oy}px) scale(${1 / sharp})`; }
function setScene(on) { scenery.dataset.on = on; for (const el of scenery.children) { el.classList.toggle('on', el.id === on); if (el.id !== on) moveSet(el.id, 'scale(.5)', 720, 480); } }
new MutationObserver(fit).observe(stage, { childList: true });
addEventListener('resize', fit); fit();

/* ---------- the board's stadium: fans that bounce and ads that scroll ---------- */
// The stadium is split into layers. The bouncing fans and the scrolling ads sit on their own layers and only move, so the browser never redraws them
// Ad board for Dotwise, MT's study app, with its own logo
const DOTWISE_AD = '<svg y="0" width="141.4" height="20" viewBox="0 0 460 64" preserveAspectRatio="xMidYMid slice"><rect width="460" height="64" fill="#001530"/><path d="M300 64Q340 30 380 44T460 20V64Z" fill="#2A7DE9"/><path d="M330 64Q370 40 410 52T460 38V64Z" fill="#F7FAF7"/><image href="data:image/png;base64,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" x="70" y="4" width="56" height="56"/><text x="140" y="48" font-family="Saira Extra Condensed, Arial Narrow, sans-serif" font-weight="800" font-size="50" fill="#FFFFFF">Dotwise</text></svg>';
// Each fan in a crowd tile goes to one of three groups: still, bouncing, or bouncing a beat later. Returns the still tiles and the two moving sets
function splitCrowd(defs) {
  const moving = ['', ''];
  const still = defs.replace(/<pattern id="(\w+)"([^>]*)>([\s\S]*?)<\/pattern>/g, (all, id, attrs, inner) => {
    const parts = inner.match(/<(rect|path|circle)[^>]*>(?:<\/\1>)?/g), keep = [parts[0]], go = [[], []];
    let fan = [], n = 0;
    const done = () => { if (fan.length) { const g = (n * 7 + 3) % 5; (g < 2 ? keep : go[g < 4 ? 0 : 1]).push(...fan); n++; fan = []; } };
    for (const p of parts.slice(1)) {
      const starts = /stroke=/.test(p) || /V18Q/.test(p);
      if (starts && !(fan.length === 1 && /stroke=/.test(fan[0]))) done();
      fan.push(p);
    }
    done();
    go.forEach((g, k) => { moving[k] += `<pattern id="m${k}${id}"${attrs}>${g.join('')}</pattern>`; });
    return `<pattern id="${id}"${attrs}>${keep.join('')}</pattern>`;
  });
  return [still, ...moving];
}
// The stands behind the goal in the shot views, with the same bouncing fans
// Only the few moving pieces are touched, so the rest of the page never has to be worked out again
let hops = 0;
setInterval(() => {
  if (document.hidden) return;
  const fans = scenery.dataset.on ? scenery.querySelectorAll('.set.on .fans') : stage.querySelectorAll('.fans');
  if (!fans.length && !scenery.dataset.on) return;
  hops++;
  const up = [hops % 2 === 0, hops % 3 !== 0];
  fans.forEach((el, i) => { el.style.transform = up[i % 2] ? 'translateY(-3px)' : ''; });
  if (scenery.dataset.on) stage.querySelectorAll('.idle').forEach((el, i) => { el.style.transform = up[i % 2] ? `translate(${i % 2 ? -2 : 2}px,-3px)` : ''; });
}, 240);
// The ad boards slide along one board every few seconds, like the LED boards at a real ground
setInterval(() => {
  if (document.hidden || calm.matches) return;
  stage.querySelectorAll('.ads > svg').forEach((s) => {
    const loop = +s.dataset.loop, back = s.classList.contains('back'), x = (k) => (back ? -loop + k * 141.4 : -k * 141.4);
    let k = (+s.dataset.k || 0) + 1;
    s.style.transition = 'transform .9s ease-in-out'; s.style.transform = `translateX(${x(k)}px)`;
    if (k * 141.4 >= loop - 1) { k = 0; setTimeout(() => { s.style.transition = 'none'; s.style.transform = `translateX(${x(0)}px)`; }, 950); }
    s.dataset.k = k;
  });
}, 3500);
let standsCache = '';
function standsArt() {
  if (standsCache) return standsCache;
  const s = ART.stands, open = s.slice(0, s.indexOf('>') + 1), defsEnd = s.indexOf('</defs>');
  const [defs, ...moving] = splitCrowd(s.slice(s.indexOf('<defs>') + 6, defsEnd)), body = s.slice(defsEnd + 7); // left open: the field drawn after it closes the svg
  const rows = body.match(/<rect x="-?\d+" y="\d+" width="\d+" height="\d+" fill="url\(#[ha]s\d\)"><\/rect>/g), cut = body.indexOf('<path d="M-1734');
  // Only as tall as the seats, so the moving layers stay small
  const layer = (k) => `<svg class="fans f${k}" width="1440" height="384" viewBox="-240 26 1920 384" preserveAspectRatio="none" style="position:absolute;left:-240px;top:26px;width:1920px;height:384px" aria-hidden="true"><defs>${moving[k]}</defs>${rows.map((r) => r.replace('url(#', `url(#m${k}`).replace('x="-1400" y', 'x="-240" y').replace('width="2380"', 'width="1220"').replace('width="1860"', 'width="700"')).join('')}</svg>`;
  standsCache = `${open}<defs>${defs}</defs>${body.slice(0, cut)}</svg>${layer(0)}${layer(1)}${open}${body.slice(cut)}`;
  return standsCache;
}
let boardEls = null, boardFor = '';
// The board's stadium as ready made elements, so coming back to the board doesn't parse it all again
function boardNodes() {
  const key = boardArt();
  if (!boardEls || boardFor !== key) { const t = document.createElement('template'); t.innerHTML = key; boardEls = [...t.content.childNodes]; boardFor = key; }
  return boardEls;
}
// How much wider the stadium is drawn on each side so it reaches the edges of a wide screen (stage units, in steps of 20)
function wideE() {
  const r = safe.getBoundingClientRect(), small = Math.min(r.width, r.height) < 560;
  if (small || !r.width) return 0;
  const k = Math.min(r.width / 1160, r.height / 900);
  return Math.max(0, Math.floor((r.width / k - 1160) / 2 / 20) * 20);
}
// The stadium with its side stands stretched outwards by E on the left and right: everything outside the pitch area is spread out,
// so the top and bottom stands get longer and the side stands wider. The pitch, ads and everything on it stay where they are
function widenStadium(s, E) {
  if (!E) return s;
  const k = 1 + E / 116, X = (x) => (x < 116 ? 116 - (116 - x) * k : x > 1044 ? 1044 + (x - 1044) * k : x), n = (v) => +(+v).toFixed(1);
  const path = (d) => d.replace(/([MLHVQTZ])([^MLHVQTZ]*)/g, (all, cmd, args) => {
    const v = args.trim() ? args.trim().split(/[\s,]+/).map(Number) : [];
    if (cmd === 'H') return 'H' + v.map((x) => n(X(x))).join(' ');
    if (cmd === 'V' || cmd === 'Z') return all;
    return cmd + v.map((x, i) => (i % 2 ? x : n(X(x)))).join(' ');
  });
  const cut = s.indexOf('<rect x="116" y="106" width="928"'), start = s.indexOf('</defs>') + 7;
  let head = s.slice(start, cut);
  head = head.replace(/ d="([^"]*)"/g, (a, d) => ` d="${path(d)}"`)
    .replace(/<rect x="(-?[\d.]+)"( y="[\d.]+")? width="([\d.]+)"/g, (a, x, y, w) => { const x0 = X(+x), x1 = X(+x + +w); return `<rect x="${n(x0)}"${y || ''} width="${n(x1 - x0)}"`; })
    .replace(/<rect width="1160" height="900"/, `<rect x="${-E}" width="${1160 + 2 * E}" height="900"`)
    .replace(/<circle cx="([\d.]+)"/g, (a, x) => `<circle cx="${n(X(+x))}"`);
  // more roof lights along the longer top and bottom edges
  for (let x = 20; x > 20 - E; x -= 110) head = head.replace('<path d="M580.0', `<rect x="${x}" y="5" width="46" height="9" rx="4" fill="#FFFBE0"></rect><rect x="${x}" y="886" width="46" height="9" rx="4" fill="#FFFBE0"></rect><rect x="${1114 - x}" y="5" width="46" height="9" rx="4" fill="#FFFBE0"></rect><rect x="${1114 - x}" y="886" width="46" height="9" rx="4" fill="#FFFBE0"></rect><path d="M580.0`);
  const top = s.slice(0, start).replace('width="1160" height="900" viewBox="0 0 1160 900" style="position:absolute;inset:0"', `width="${1160 + 2 * E}" height="900" viewBox="${-E} 0 ${1160 + 2 * E} 900" style="position:absolute;left:${-E}px;top:0"`);
  return top + head + s.slice(cut);
}
let boardCache = '', boardE = -1;
function boardArt() {
  const E = wideE();
  if (boardCache && boardE === E) return boardCache;
  boardE = E;
  const s = widenStadium(ART.stadium, E), open = s.slice(0, s.indexOf('>') + 1), defsEnd = s.indexOf('</defs>');
  let defs = s.slice(s.indexOf('<defs>') + 6, defsEnd); const body = s.slice(defsEnd + 7, -6);
  const [still, ...moving] = splitCrowd(defs); defs = still;
  // The rings of seats, each tier without the one inside it, so the bouncing fans stay in their own tier
  const tiers = [...body.matchAll(/<path d="(M580(?:\.0)? \d+H-?[\d.]+[^"]*)" fill="url\(#(\w+)\)"><\/path>/g)].map((m) => [m[1], m[2]]);
  const inner = { h: 'M580 106H140Q116 106 116 130V770Q116 794 140 794H580Z', a: 'M580 106H1020Q1044 106 1044 130V770Q1044 794 1020 794H580Z' };
  const holeOf = (i) => (i + 2 < tiers.length ? tiers[i + 2][0] : inner[tiers[i][1][0]]);
  const layer = (k) => `${open.replace('style="', `class="fans f${k}" style="`)}<defs>${moving[k]}</defs>${tiers.map(([d, id], i) => `<path fill-rule="evenodd" d="${d}${holeOf(i)}" fill="url(#m${k}${id})"/>`).join('')}</svg>`;
  // The white lines between the tiers go on top, so a bouncing head never covers them
  const lines = body.match(/<rect x="-?[\d.]+" y="\d+" width="[\d.]+" height="\d+" rx="\d+" fill="none" stroke="#FFFFFF" stroke-width="6"><\/rect>/g);
  const cut = body.indexOf('<g stroke="#FFFFFF" stroke-width="4"');
  const below = lines.reduce((b, l) => b.replace(l, ''), body.slice(0, cut)), above = lines.join('') + body.slice(cut);
  // Ad boards: the six along the top, used for every strip
  const ads = [];
  for (const m of above.matchAll(/<svg x="([\d.]+)" y="106" width="141.4" height="20"/g)) {
    let i = m.index, depth = 0, j = i;
    const re = /<svg\b|<\/svg>/g; re.lastIndex = i;
    for (let t; (t = re.exec(above)); ) { depth += t[0] === '</svg>' ? -1 : 1; if (!depth) { j = t.index + 6; break; } }
    ads.push([+m[1], above.slice(i, j).replace(/^<svg x="[\d.]+" y="106"/, '<svg y="0"')]);
  }
  ads.sort((a, b) => a[0] - b[0]);
  ads.splice(3, 0, [0, DOTWISE_AD]);
  const loop = ads.length * 141.4, row = [...ads, ...ads].map(([, a], k) => a.replace('<svg y="0"', `<svg x="${(k * 141.4).toFixed(1)}" y="0"`)).join('');
  const strip = (css, dir) => `<div class="ads" style="${css}"><svg width="${loop * 2}" height="20" class="${dir}" data-loop="${loop}" style="transform:translateX(${dir === 'back' ? -loop : 0}px)" aria-hidden="true">${row}</svg></div>`;
  const wide = open.replace('style="', 'style="overflow:visible;'); // the stands carry on past the edges on wide screens
  boardCache = `${wide}<defs>${defs}</defs><rect x="-1500" y="-1500" width="4160" height="3900" fill="#C3D0DE"/>${below}</svg>${layer(0)}${layer(1)}${wide}${above.replace('d="M0 0H1160V900H0Z', 'd="M-1500 -1500H2660V2400H-1500Z').replace('fill="#030816" opacity=".78"', 'fill="#030816" opacity=".5"')}</svg>
    ${strip('left:156px;top:106px;width:848.4px', 'go')}${strip('left:156px;top:774px;width:848.4px', 'back')}
    ${strip('left:116px;top:732px;width:564px;transform:rotate(-90deg)', 'go')}${strip('left:1044px;top:168px;width:564px;transform:rotate(90deg)', 'go')}`;
  return boardCache;
}

/* ---------- badges and kits ---------- */
// Clubs in the Champions League get a plain name tag with three letters, the same for all of them
const tagArt = (b) => `<rect x="0" y="22" width="100" height="76" rx="13" fill="${b.c1}" stroke="${lightness(b.c1) < 70 ? '#AFC0E4' : '#10223F'}" stroke-width="5"/><text x="50" y="78" text-anchor="middle" font-family="Saira Extra Condensed, Arial Narrow, sans-serif" font-weight="800" font-size="51" fill="${pale(b.c1) ? '#10223F' : '#fff'}">${b.code}</text>`;
// Made up club crests: a shield in two colours with one bold emblem on it
const CLUB_SHAPES = ['M50 4Q70 14 94 14V62Q94 96 50 117Q6 96 6 62V14Q30 14 50 4Z', 'M10 10H90L95 24V66Q92 92 50 117Q8 92 5 66V24Z', 'M6 10Q28 18 50 6Q72 18 94 10V70Q90 100 50 116Q10 100 6 70Z', 'M50 5L92 20V72L50 116L8 72V20Z', 'M8 8H92V80Q92 104 50 116Q8 104 8 80Z'];
// Each layout is one flat block of the second colour, then where the emblem sits and how big it is
const CLUB_FIELDS = [
  ['', 50, 57, 1.15], ['M0 86H100V120H0Z', 50, 48, 0.95], ['M0 0H100V32H0Z', 50, 67, 0.92], ['M0 0H27V120H0Z', 59, 57, 0.86],
  ['M50 20A39 39 0 1 0 50.1 20Z', 50, 59, 0.98, true], ['M0 72L50 98L100 72V120H0Z', 50, 48, 0.95],
];
const EMBLEMS = {
  Anchor: 'M-4 -13H-13V-19H-4V-21A7 7 0 1 1 4 -21V-19H13V-13H4V17Q13 15 16 7L10 8L19 -4L26 10L21 8Q16 26 0 28Q-16 26 -21 8L-26 10L-19 -4L-10 8L-16 7Q-13 15 -4 17Z',
  Leaf: 'M0 -28Q24 -10 18 8Q13 19 3 19V29H-3V19Q-13 19 -18 8Q-24 -10 0 -28ZM-2 -12V14H2V-12Z',
  Sun: 'M0 -28L6 -16L19 -20L16 -7L28 0L16 7L19 20L6 16L0 28L-6 16L-19 20L-16 7L-28 0L-16 -7L-19 -20L-6 -16ZM0 -9A9 9 0 1 0 .1 -9Z',
  Flame: 'M2 -29Q6 -14 15 -5Q24 8 14 20Q8 28 0 28Q-14 27 -18 14Q-20 2 -10 -8Q-8 -2 -4 0Q-6 -16 2 -29ZM1 6Q-8 14 -5 20Q0 26 6 20Q8 13 1 6Z',
  Bell: 'M-3 -28H3V-22Q17 -18 17 0Q17 12 23 17V21H-23V17Q-17 12 -17 0Q-17 -18 -3 -22ZM-7 24H7Q6 30 0 30Q-6 30 -7 24Z',
  Key: 'M0 -28A12 12 0 0 1 4 -5V10H13V17H4V21H11V28H-4V-5A12 12 0 0 1 0 -28ZM0 -21A5 5 0 1 0 .1 -21Z',
  Lighthouse: 'M0 -29L9 -21V-13H7L12 28H-12L-7 -13H-9V-21ZM-5 -4L-6 5H6L5 -4ZM-7 13L-8 21H8L7 13ZM13 -19L27 -24V-11L13 -15ZM-13 -19L-27 -24V-11L-13 -15Z',
  Acorn: 'M-2 -29H3V-22Q19 -21 20 -7H-20Q-19 -21 -2 -22ZM-16 -3H16Q16 18 0 28Q-16 18 -16 -3Z',
  Compass: 'M0 -29L7 -7L29 0L7 7L0 29L-7 7L-29 0L-7 -7ZM0 -5A5 5 0 1 0 .1 -5Z',
  Feather: 'M20 -28Q24 -6 8 10L2 12L6 15Q0 20 -7 19L-15 29L-20 26L-10 13Q-14 -2 -2 -15Q8 -25 20 -28ZM11 -15L-7 10L-4 12L13 -14Z',
  Wheat: 'M-2 30V16Q-15 15 -16 3Q-5 4 -2 11V3Q-15 1 -16 -11Q-5 -10 -2 -3V-11Q-10 -19 0 -30Q10 -19 2 -11V-3Q5 -10 16 -11Q15 1 2 3V11Q5 4 16 3Q15 15 2 16V30Z',
  Peaks: 'M-29 22L-9 -20L0 -3L8 -14L29 22ZM-9 -9L-15 4L-9 1L-4 5L-3 3Z',
};
// Flat crests: two solid colours and a white edge, nothing else
function clubArt(b) {
  const id = 'c' + ++uid, shape = CLUB_SHAPES[b.shape], [block, x, y, size, swap] = CLUB_FIELDS[b.field];
  return `<defs><clipPath id="${id}"><path d="${shape}"/></clipPath></defs><path d="${shape}" fill="#fff" stroke="#fff" stroke-width="10" stroke-linejoin="round"/><g clip-path="url(#${id})"><rect width="100" height="120" fill="${b.c1}"/><path d="${block}" fill="${b.c2}"/></g><path d="${shape}" fill="none" stroke="${b.c2}" stroke-width="6" stroke-linejoin="round"/><path d="${EMBLEMS[b.emblem]}" transform="translate(${x} ${y}) scale(${size})" fill="${swap ? b.c1 : b.c2}" fill-rule="evenodd"/>`;
}
// Real club badges, when a crests folder sits next to the game. Without it the flat crests are drawn instead
const CREST_RATIO = {"aek-athens":0.77,"arsenal":0.85,"aston-villa":0.71,"atletico-madrid":0.8,"barcelona":0.9,"bayern-munich":0.99,"borussia-dortmund":1.06,"club-brugge":0.72,"como":0.95,"fenerbahce":1.0,"feyenoord":1.02,"galatasaray":0.73,"inter-milan":1.08,"lask":0.81,"lens":0.75,"lille":1.06,"liverpool":0.92,"manchester-city":1.0,"manchester-united":1.01,"napoli":1.0,"paris-saint-germain":1.0,"porto":0.74,"psv-eindhoven":1.08,"rb-leipzig":1.51,"real-betis":1.02,"real-madrid":0.7,"roma":0.8,"sabah":0.81,"shakhtar-donetsk":0.67,"slavia-prague":0.9,"slovan-bratislava":0.79,"sporting-cp":0.71,"vfb-stuttgart":0.89,"viking":1.65,"villarreal":0.76}; // width over height of each badge picture
// The moving background behind every page: a big football drawn from glowing lines, turning slowly in real 3D,
// with purple and pink light drifting behind it. It is drawn fresh at the screen's own sharpness, so it never looks blurry
document.body.insertAdjacentHTML('afterbegin', '<div id="bgfx" aria-hidden="true"><i class="glow"></i><i class="glow two"></i><canvas id="bgball"></canvas><i class="floor"></i></div>');
(function bgBall() {
  // The corners of a football's panels (a truncated icosahedron) and the seams between them
  const f = (1 + Math.sqrt(5)) / 2, P = [], E = [];
  const cyc = (a, b, c) => [[a, b, c], [b, c, a], [c, a, b]];
  const signs = (v) => { let out = [[]]; for (const x of v) out = out.flatMap((o) => (x ? [[...o, x], [...o, -x]] : [[...o, 0]])); return out; };
  for (const base of [[0, 1, 3 * f], [1, 2 + f, 2 * f], [f, 2, f * f * f]]) for (const p of cyc(...base)) for (const q of signs(p)) if (!P.some((r) => r.every((x, i) => Math.abs(x - q[i]) < 1e-6))) P.push(q);
  const R0 = Math.hypot(...P[0]);
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) if (Math.abs(Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1], P[i][2] - P[j][2]) - 2) < 1e-6) E.push([i, j]);
  // each seam is bent onto the ball's surface so the ball looks round, not faceted
  const seams = E.map(([i, j]) => Array.from({ length: 7 }, (_, k) => { const t = k / 6, v = P[i].map((x, d) => x + (P[j][d] - x) * t), l = Math.hypot(...v); return v.map((x) => x / l); }));
  const cv = document.getElementById('bgball'), ctx = cv.getContext('2d');
  const stars = Array.from({ length: 48 }, (_, i) => ({ a: i * 2.39, v: 0.05 + (i % 5) * 0.018, d: 1.12 + ((i * 37) % 40) / 100, tilt: 0.3 + ((i * 53) % 100) / 70, spin: ((i * 71) % 100) / 16, size: 5 + (i % 4) * 2.4, tw: 1.5 + (i % 7) * 0.4, rot: (i % 2 ? 1 : -1) * 0.3, col: ['#FFFFFF', '#9FE6FF', '#E7A8FF', '#FF8BF2'][i % 4] }));
  let W = 0, H = 0, dpr = 1, last = 0, cost = 0; // cost: how long a frame takes here, so slower computers get a lighter ball
  const size = () => { dpr = Math.min(1.5, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; };
  addEventListener('resize', size); size();
  const draw = (now) => {
    requestAnimationFrame(draw);
    if (now - last < (cost > 6 ? 66 : 40)) return; // 25 frames a second is plenty for something this slow (15 on a slow computer)
    last = now;
    if (document.hidden || (stage.querySelector('#pitch, #fp') && !stage.querySelector('.walkout'))) return; // nothing to draw behind the board or a shot
    const t0 = performance.now(), t = now / 1000, yaw = t * 0.12, tilt = 0.35 + Math.sin(t * 0.07) * 0.15, cy = Math.cos(yaw), sy = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt);
    const r = Math.min(W * 0.36, H * 0.56), ox = W * 0.3 + Math.sin(t * 0.05) * W * 0.03, oy = H * 0.52 + Math.cos(t * 0.06) * H * 0.03;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    // the seams pulse: the cyan to magenta sweep slides slowly back and forth across the ball
    const pulse = (Math.sin(t * 0.6) + 1) / 2, sw = r * (0.6 + pulse * 0.8);
    const g = ctx.createLinearGradient(ox - sw, oy - sw, ox + sw, oy + sw);
    g.addColorStop(0, '#47D8FF'); g.addColorStop(0.3 + pulse * 0.3, '#6A5CFF'); g.addColorStop(1, '#FF3DF0');
    ctx.strokeStyle = g; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const proj = ([x, y, z]) => { const x1 = x * cy + z * sy, z1 = -x * sy + z * cy, y1 = y * ct - z1 * st, z2 = y * st + z1 * ct, k = 3.2 / (3.2 - z2); return [ox + x1 * r * k, oy + y1 * r * k, z2]; };
    // seams at the back are faint, seams at the front bright, each drawn wide and soft then thin and sharp for a glow
    const lines = seams.map((s) => { const q = s.map(proj); return [q, q.reduce((a, p) => a + p[2], 0) / q.length]; }).sort((a, b) => a[1] - b[1]);
    // grouped into four brightness bands so the whole ball is only a handful of strokes
    const bands = [[], [], [], []];
    for (const [q, z] of lines) bands[Math.min(3, Math.max(0, Math.floor(((z + 1) / 2) * 4)))].push(q);
    for (const [w, a] of cost > 6 ? [[2.2, 0.85]] : [[9, 0.07], [2.2, 0.85]]) {
      ctx.lineWidth = w;
      bands.forEach((band, i) => {
        ctx.globalAlpha = a * (0.18 + 0.82 * ((i + 0.5) / 4) ** 1.6);
        ctx.beginPath(); for (const q of band) q.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
      });
    }
    // little stars orbiting the ball on tilted paths, twinkling, smaller and dimmer when they pass behind it
    for (const s of stars) {
      const ang = s.a + t * s.v, c = Math.cos(ang), n = Math.sin(ang), x = c * s.d, y0 = n * s.d * Math.sin(s.tilt), z0 = n * s.d * Math.cos(s.tilt);
      const x2 = x * Math.cos(s.spin) - y0 * Math.sin(s.spin), y2 = x * Math.sin(s.spin) + y0 * Math.cos(s.spin), k = 3.2 / (3.2 - z0);
      const sx = ox + x2 * r * k, sy2 = oy + y2 * r * k, behind = z0 < 0 && Math.hypot(x2, y2) < 1;
      const tw = 0.55 + 0.45 * Math.sin(t * s.tw + s.a * 3), size = s.size * k * (cost > 6 ? 1 : 1.25);
      ctx.globalAlpha = (behind ? 0.25 : 0.95) * tw;
      ctx.fillStyle = s.col; ctx.beginPath();
      for (let i = 0; i < 10; i++) { const rr = i % 2 ? size * 0.42 : size, aa = -Math.PI / 2 + (i * Math.PI) / 5 + t * s.rot; ctx.lineTo(sx + Math.cos(aa) * rr, sy2 + Math.sin(aa) * rr); }
      ctx.closePath(); ctx.fill();
      if (!behind && cost <= 6) { ctx.globalAlpha = 0.18 * tw; ctx.beginPath(); ctx.arc(sx, sy2, size * 2.2, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
    cost = cost * 0.9 + (performance.now() - t0) * 0.1;
  };
  requestAnimationFrame(draw);
})();
let realCrests = false;
// Once the folder is found, every badge and the Champions League pictures are fetched straight away in the background,
// so they are ready before any screen needs them instead of popping in late
const crestStore = [];
function preloadCrests() {
  const files = [...Object.keys(CREST_RATIO), 'ucl-logo-white', 'ucl-logo-dark', 'ucl-trophy-light', 'ucl-trophy-dark', 'ball', 'ball-cl'];
  files.forEach((f, i) => setTimeout(() => { const im = new Image(); im.decoding = 'async'; im.src = `crests/${f}.png`; im.decode?.().catch(() => {}); crestStore.push(im); }, i * 15));
}
const crestProbe = new Image(); crestProbe.onload = () => { realCrests = true; preloadCrests(); }; crestProbe.src = 'crests/real-madrid.png';
const crestSlug = (name) => name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function crestInner(b) {
  if (b.img && realCrests) {
    // Every badge covers about the same area, so tall shields and round badges look the same size
    const r = CREST_RATIO[b.img.slice(7, -4)] || 0.85;
    let w = Math.min(110, Math.sqrt(10750 * r)), h = w / r;
    if (h > 124) { h = 124; w = h * r; }
    return `<image href="${b.img}" x="${(50 - w / 2).toFixed(1)}" y="${(60 - h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" preserveAspectRatio="xMidYMid meet"/>`;
  }
  if (b.emblem) return clubArt(b);
  if (b.code) return tagArt(b);
  const id = 'c' + ++uid, shape = SHAPES[b.shape];
  return `<defs><clipPath id="${id}"><path d="${shape}"/></clipPath></defs><g clip-path="url(#${id})"><rect width="100" height="120" fill="${b.c1}"/><path d="${PATTERNS[b.pattern]}" fill="${b.c2}"/></g><path d="${shape}" fill="none" stroke="#fff" stroke-width="9" stroke-linejoin="round"/><path d="${shape}" fill="none" stroke="#10223F" stroke-width="4.5" stroke-linejoin="round"/><circle cx="50" cy="58" r="26" fill="#fff" stroke="#10223F" stroke-width="3"/><path d="${ICONS[b.icon]}" transform="translate(50 58)" fill="#10223F" fill-rule="evenodd"/>`;
}
const crest = (b, h) => `<svg width="${h * 5 / 6}" height="${h}" viewBox="-5 -4 110 128" aria-hidden="true" style="flex:none">${crestInner(b)}</svg>`;
const fillCrests = (box = stage) => box.querySelectorAll('svg[data-crest]').forEach((el) => { el.setAttribute('viewBox', '-5 -4 110 128'); el.innerHTML = crestInner(G.teams[+el.dataset.crest].badge); });

// Shirt patterns are drawn large and cut to the shape of the shirt
const DESIGNS = {
  Plain: '', Stripes: 'M15.2 0h3.4v48h-3.4ZM22.3 0h3.4v48h-3.4ZM29.4 0h3.4v48h-3.4Z', Hoops: 'M0 15h48v3.6H0ZM0 22.200h48v3.6H0ZM0 29.400h48V33H0Z',
  Halves: 'M24 0h24v48H24Z', Sash: 'M8 10H18L38 31V38H32Z', Sleeves: 'M0 0H14.6L15.4 22V48H0ZM48 0H33.4L32.6 22V48H48Z', 'Chest band': 'M14.8 20H33.2V29H14.8Z',
};
const SHIRT = 'M19.5 13.4Q24 16 28.5 13.4L34 15.3Q36.6 16.3 37.6 18.8L40.4 25.4L35.4 27.4L33.2 23V33.4Q24 35.400 14.8 33.4V23L12.6 27.4L7.6 25.4L10.4 18.8Q11.4 16.3 14 15.3Z';
const lightness = (hex) => { const n = parseInt(hex.slice(1), 16); return (n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11; };
const pale = (hex) => lightness(hex) > 165;
const edge = (kit) => (lightness(kit.c1) < 60 ? '#B9C9E4' : '#0C1830');
const number = (num, kit, size = 13) => `<text x="24" y="28" text-anchor="middle" font-family="Saira Extra Condensed, Arial Narrow, sans-serif" font-weight="800" font-size="${size}" fill="${pale(kit.c1) ? '#10223F' : '#fff'}" stroke="${pale(kit.c1) ? '#fff' : '#10223F'}" stroke-width="${['Plain', 'Sleeves'].includes(kit.design) ? 0 : 1.6}" paint-order="stroke" stroke-linejoin="round">${num}</text>`;
function shirtArt(kit, shape) {
  const id = 's' + ++uid;
  return `<clipPath id="${id}"><path d="${shape}"/></clipPath><g clip-path="url(#${id})"><path d="M0 0H48V48H0Z" fill="${kit.c1}"/><path d="${DESIGNS[kit.design]}" fill="${kit.c2}"/><path d="M28 30Q33 26 33 12H48V48H28Z" fill="#000" opacity=".1"/></g><path d="${shape}" fill="none" stroke="${edge(kit)}" stroke-width=".9" stroke-linejoin="round"/>`;
}
// The inside of the collar, so the shirt looks worn by nobody
const collar = (o) => `<path d="M19.5 13.4Q24 10.800 28.5 13.4Q24 16.400 19.5 13.4Z" fill="#0A1428" stroke="${o}" stroke-width=".8" stroke-linejoin="round"/>`;
const mitt = (x, flip, o) => `<g transform="translate(${x} 3) scale(${flip} 1)" stroke="${o}" stroke-width=".8" stroke-linejoin="round"><path d="M-2.500 9V3.500Q-2.500 .5 -1 .5T.6 2.500Q.8 -.6 2.200 -.6T3.700 2.300Q4 .4 5.300 .5T6.600 3.500V9Z" fill="#fff"/><path d="M-2.500 6.500L-4.600 4.600Q-5.800 4 -5.500 5.500L-2.500 9.500Z" fill="#fff"/></g>`;
// Every player is a football shirt on a board game stand. Keepers get a pair of gloves
function fig(size, num, kit, gk) {
  const o = edge(kit);
  return `<svg class="fig" width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true" style="overflow:visible"><ellipse cx="24" cy="44.600" rx="15" ry="3.200" fill="#04101F" opacity=".4"/><path d="M10.500 40.500V43Q10.500 46.500 24 46.500T37.500 43V40.500Z" fill="${kit.c1}" stroke="${o}" stroke-width=".9"/><path d="M10.500 40.500V43Q10.500 46.500 24 46.500T37.500 43V40.500Z" fill="#000" opacity=".28"/><ellipse cx="24" cy="40.500" rx="13.500" ry="3.500" fill="${kit.c1}" stroke="${o}" stroke-width=".9"/><g class="top"><path d="M22.300 28H25.700V40.600Q24 41.600 22.300 40.600Z" fill="#C9D4E4" stroke="${o}" stroke-width=".8"/><g transform="translate(-6 -14.500) scale(1.250)">${shirtArt(kit, SHIRT)}${collar(o)}${number(num, kit)}</g>${gk ? mitt(4.500, 1, o) + mitt(43.500, -1, o) : ''}</g></svg>`;
}
// Players up close are a floating shirt over a pair of boots.
const bootPair = (o) => [[16.5, 1], [31.5, -1]].map(([x, flip], n) => `<g class="step${n ? ' two' : ''}"><g transform="translate(${x} 41) scale(${flip} 1) rotate(6)" stroke="${o}" stroke-width="1" stroke-linejoin="round"><path d="M-2.6 -3.4Q0 -4.6 2.6 -3.4L3 .2Q5 2 4.4 5H-5.6Q-6.2 1.800 -3.200 .2Z" fill="#fff"/><path d="M-5.7 4.4H4.6V5.8Q-.5 7 -5.7 5.800Z" fill="#E14A1F"/><path d="M-2 .6H1.800M-2.400 2.200H2.200" fill="none" stroke-linecap="round"/></g></g>`).join('');
function floatFig(size, num, kit) {
  const o = edge(kit);
  return `<svg class="fig" width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true" style="overflow:visible"><ellipse cx="24" cy="46.6" rx="16" ry="2.2" fill="#04101F" opacity=".35"/>${bootPair('#10223F')}<g class="top"><g transform="translate(-7.2 -9.5) scale(1.3)">${shirtArt(kit, SHIRT)}${collar(o)}${number(num, kit)}</g></g></svg>`;
}
// A shirt hung over a seat in the dugout
const seated = (num, kit) => `<svg width="58" height="58" viewBox="2 4 44 44" aria-hidden="true"><g transform="translate(-2.400 2) scale(1.100)">${shirtArt(kit, SHIRT)}${collar(edge(kit))}${number(num, kit)}</g></svg>`;
const ghost = `<svg width="60" height="60" viewBox="0 0 48 48" aria-hidden="true" style="overflow:visible"><g fill="#93A3B5" stroke="#5F7185" stroke-width=".9"><path d="M10.500 40.500V43Q10.500 46.500 24 46.500T37.500 43V40.500Z"/><ellipse cx="24" cy="40.500" rx="13.500" ry="3.500"/><path d="M22.300 28H25.700V40.600Q24 41.600 22.300 40.600Z"/><path d="${SHIRT}" transform="translate(-6 -14.500) scale(1.250)"/></g><text x="24" y="21" text-anchor="middle" font-family="Saira Extra Condensed, Arial Narrow, sans-serif" font-weight="800" font-size="18" fill="#E9EFF6">?</text></svg>`;
const shirt = (num, kit, size) => `<svg width="${size}" height="${size * 0.68}" viewBox="6 10.500 36 24.500" aria-hidden="true">${shirtArt(kit, SHIRT)}${collar(edge(kit))}${number(num, kit)}</svg>`;
const ballSvg = (size) => `<svg width="${size}" height="${size}" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="8.2" fill="#fff" stroke="#10223F" stroke-width=".7"/><path d="M9 5.8l3 2.2-1.1 3.5H7.1L6 8z" fill="#10223F"/><path d="M9 5.8V3M12 8l2.7-.9M10.9 11.5l1.7 2.3M7.1 11.5l-1.7 2.3M6 8l-2.7-.9" stroke="#10223F" stroke-width=".7"/><path d="M6.8 1.3L9 3l2.2-1.7zM16.9 7.2l-2.2-.1.2 3 1.6 1.2zM12.6 13.8l-1 2.8 2.6-1.4zM5.4 13.8l1 2.8-2.6-1.4zM1.1 7.2l2.2-.1-.2 3-1.6 1.2z" fill="#10223F"/></svg>`;
function paintTeams(teams) {
  const set = (k, v) => { stage.style.setProperty(k, v); scenery.style.setProperty(k, v); };
  set('--h1', teams[0].kit.c1); set('--h2', teams[0].kit.c2); set('--a1', teams[1].kit.c1); set('--a2', teams[1].kit.c2);
}

// The event cards were drawn with older figures, so swap in the current ones
const cardFig = (kind, x, y, w, size, num, kit) => { ART.events[kind] = ART.events[kind].replace(new RegExp(`<svg x="${x}" y="${y}"[\\s\\S]*?</svg>`), fig(size, num, kit).replace('<svg ', `<svg x="${w[0]}" y="${w[1]}" `)); };
cardFig('knock', 65, 16, [73, 34], 150, 7, { c1: '#E14A1F', c2: '#fff', c3: '#fff', design: 'Sleeves' });
cardFig('rumour', 80, 62, [80, 62], 70, 10, { c1: '#10223F', c2: '#10223F', c3: '#10223F', design: 'Plain' });

const spokes = Array.from({ length: 14 }, (_, i) => { const a = (i * Math.PI) / 7, b = a + Math.PI / 14; return `M150 150L${150 + 400 * Math.cos(a)} ${150 + 400 * Math.sin(a)}L${150 + 400 * Math.cos(b)} ${150 + 400 * Math.sin(b)}Z`; }).join('');
ART.events.penalty = `<rect width="300" height="190" fill="#1B7F45"/><path d="${spokes}" fill="#2FA862" opacity=".6"/><path d="${Array.from({ length: 13 }, (_, i) => `M${62 + i * 14.600} 24V112`).join('')}${Array.from({ length: 6 }, (_, i) => `M62 ${34 + i * 15}H238`).join('')}" stroke="#fff" stroke-width="1.500" opacity=".55"/><path d="M58 116V22H242V116" fill="none" stroke="#fff" stroke-width="9" stroke-linejoin="round"/><path d="M0 118H300" stroke="#fff" stroke-width="5"/><ellipse cx="150" cy="172" rx="34" ry="8" fill="#fff"/>${ballSvg(62).replace('<svg ', '<svg x="119" y="108" ')}`;

/* ---------- asking the player something ---------- */
// Draws a screen and waits for a click on anything with data-v
function ask(html) {
  const keep = document.activeElement?.dataset?.v;
  const scrolled = [...stage.querySelectorAll('[data-scroll]')].map((el) => [el.dataset.scroll, el.scrollTop]);
  stage.innerHTML = html; if (G) fillCrests();
  fit();
  for (const [name, y] of scrolled) { const el = stage.querySelector(`[data-scroll="${name}"]`); if (el) el.scrollTop = y; }
  if (keep) stage.querySelector(`[data-v="${CSS.escape(keep)}"]`)?.focus({ preventScroll: true });
  return clicked(stage);
}
function clicked(root) {
  const s = session;
  return new Promise((go) => {
    root.onclick = (e) => {
      const b = e.target.closest('[data-v]');
      if (!b || b.disabled || s !== session) return;
      e.stopPropagation(); root.onclick = null; go(b.dataset.v);
    };
  });
}
// The same, on top of what is already there
async function askOver(html) {
  const el = document.createElement('div');
  el.className = 'over'; el.setAttribute('role', 'dialog'); el.innerHTML = html;
  stage.append(el); if (G) fillCrests();
  el.querySelector('[data-v]')?.focus({ preventScroll: true });
  const v = await clicked(el);
  el.remove();
  return v;
}
const tell = (title, text, button = 'Continue') => askOver(`<div class="box"><h2>${title}</h2>${text}<button class="gold" data-v="ok">${button}</button></div>`);
const handOver = (team, why) => tell(`Pass to ${esc(team.name)}`, `<p>${why}</p>`, 'I’m ready');
async function toast(text, small = '', ms = 1200) {
  stage.querySelector('.toast')?.remove();
  const el = document.createElement('div');
  el.className = 'toast'; el.setAttribute('role', 'status'); el.innerHTML = esc(text) + (small ? `<small>${esc(small)}</small>` : '');
  stage.append(el); await wait(ms); el.remove();
}

/* ---------- sound ---------- */
// The only sounds are the crowd, which never stops, and a cheer when something happens
let audio = null, sound = true, clips = null, murmur = null;
try { sound = localStorage.getItem('touchline-sound') !== 'off'; } catch {}
const CROWD = 0.22; // how loud the crowd is, from 0 to 1
async function startCrowd() {
  if (!sound || clips) return;
  clips = {};
  try {
    audio = new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
    const load = async (name) => audio.decodeAudioData(await (await fetch(name + '.mp3')).arrayBuffer());
    [clips.crowd, clips.cheer] = await Promise.all([load('crowd'), load('cheer')]);
    const src = audio.createBufferSource();
    murmur = audio.createGain(); murmur.gain.value = 0;
    // The recording repeats every 20 seconds, so this loop has no audible join
    Object.assign(src, { buffer: clips.crowd, loop: true, loopStart: 0.4, loopEnd: 20.4 });
    src.connect(murmur).connect(audio.destination); src.start();
    crowdLevel();
  } catch { murmur = null; }
}
function crowdLevel(v = CROWD, seconds = 1.5) { if (murmur) murmur.gain.setTargetAtTime(sound ? v : 0, audio.currentTime, seconds / 3); }
function cheer(volume = 0.75) {
  if (!sound || !murmur) return;
  const src = audio.createBufferSource(), out = audio.createGain();
  out.gain.value = volume; src.buffer = clips.cheer; src.connect(out).connect(audio.destination); src.start();
  // The whole ground stays excited for a few seconds afterwards
  crowdLevel(CROWD * 1.6, 0.6); setTimeout(() => crowdLevel(CROWD, 4), 4500);
}
function setSound(on) {
  sound = on;
  try { localStorage.setItem('touchline-sound', on ? 'on' : 'off'); } catch {}
  if (on) startCrowd();
  crowdLevel(CROWD, 0.4);
}
// Browsers only allow sound after the first click or key press
for (const kind of ['pointerdown', 'keydown']) addEventListener(kind, startCrowd);
document.addEventListener('visibilitychange', () => { if (audio) document.hidden ? audio.suspend() : audio.resume(); });
