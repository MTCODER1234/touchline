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
  const [w, h] = !phone ? [1440, 900] : pitch ? [1150, 552] : [900, 470], k = Math.min(width / w, height / h);
  const W = phone ? width / k : 1440, H = phone ? height / k : 900;
  Object.assign(stage.style, { width: W + 'px', height: H + 'px', transform: `translate(${left + (width - W * k) / 2}px, ${top + (height - H * k) / 2}px) scale(${k})` });
}
// The stadium for both shot views is built once per match and waits behind the board, so switching to a shot is instant
let built = '', sharp = 1;
function buildScenery() {
  const key = JSON.stringify([stage.classList.contains('night'), G.teams.map((T) => [T.kit, T.badge]), innerWidth, innerHeight]);
  if (key === built) return;
  built = key; paintTeams(G.teams); fit();
  // Drawn at the size of the screen, so it stays crisp
  sharp = Math.max(0.5, sceneScale());
  const art = (field) => (ART.stands + field).replace('<svg width="1440" height="900"', `<svg width="${1440 * sharp}" height="${900 * sharp}"`);
  scenery.innerHTML = `<div class="set" id="front">${art(ART.field)}</div><div class="set" id="behind">${art(ART.kfield)}</div>`;
  fillCrests(scenery); setScene('');
}
// Moves one of the two sets the same way as the things in front of it
function moveSet(id, move, ox, oy, down = 0) { document.getElementById(id).style.transform = `translate(${ox}px,${oy}px) ${move} translate(${-ox}px,${down - oy}px) scale(${1 / sharp})`; }
function setScene(on) { scenery.dataset.on = on; for (const el of scenery.children) { el.classList.toggle('on', el.id === on); if (el.id !== on) moveSet(el.id, 'scale(.5)', 720, 480); } }
new MutationObserver(fit).observe(stage, { childList: true });
addEventListener('resize', fit); fit();

/* ---------- the board's stadium: fans that bounce and ads that scroll ---------- */
// The stadium is split into layers. The bouncing fans and the scrolling ads sit on their own layers and only move, so the browser never redraws them
let boardCache = '';
function boardArt() {
  if (boardCache) return boardCache;
  const s = ART.stadium, open = s.slice(0, s.indexOf('>') + 1), defsEnd = s.indexOf('</defs>');
  let defs = s.slice(s.indexOf('<defs>') + 6, defsEnd), body = s.slice(defsEnd + 7, -6);
  // Each fan in a crowd tile goes to one of three groups: still, bouncing, or bouncing a beat later
  const moving = ['', ''];
  defs = defs.replace(/<pattern id="(\w+)"([^>]*)>([\s\S]*?)<\/pattern>/g, (all, id, attrs, inner) => {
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
  // The rings of seats, each tier without the one inside it, so the bouncing fans stay in their own tier
  const tiers = [...body.matchAll(/<path d="(M580\.0 \d+H\d+[^"]*)" fill="url\(#(\w+)\)"><\/path>/g)].map((m) => [m[1], m[2]]);
  const inner = { h: 'M580 106H140Q116 106 116 130V770Q116 794 140 794H580Z', a: 'M580 106H1020Q1044 106 1044 130V770Q1044 794 1020 794H580Z' };
  const holeOf = (i) => (i + 2 < tiers.length ? tiers[i + 2][0] : inner[tiers[i][1][0]]);
  const layer = (k) => `${open.replace('style="', `class="fans f${k}" style="`)}<defs>${moving[k]}</defs>${tiers.map(([d, id], i) => `<path fill-rule="evenodd" d="${d}${holeOf(i)}" fill="url(#m${k}${id})"/>`).join('')}</svg>`;
  // The white lines between the tiers go on top, so a bouncing head never covers them
  const lines = body.match(/<rect x="\d+" y="\d+" width="\d+" height="\d+" rx="\d+" fill="none" stroke="#FFFFFF" stroke-width="6"><\/rect>/g);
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
  const loop = ads.length * 141.4, row = [...ads, ...ads].map(([, a], k) => a.replace('<svg y="0"', `<svg x="${(k * 141.4).toFixed(1)}" y="0"`)).join('');
  const strip = (css, dir) => `<div class="ads" style="${css}"><svg width="${loop * 2}" height="20" class="${dir}" style="--loop:${-loop}px" aria-hidden="true">${row}</svg></div>`;
  boardCache = `${open}<defs>${defs}</defs>${below}</svg>${layer(0)}${layer(1)}${open}${above}</svg>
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
function crestInner(b) {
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
