// Small pieces of artwork and page helpers shared by every screen
const stage = document.getElementById('stage');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let uid = 0, session = 0;
const euro = (n) => (n >= 1000 ? '€' + (n / 1000).toFixed(2).replace(/0$/, '') + 'B' : '€' + n + 'M');
const pct = (n) => Math.round(n * 100) + '%';
// Waits, but never comes back if the player has left for another game
const wait = (ms) => { const s = session; return new Promise((go) => setTimeout(() => s === session && go(), calm.matches ? Math.min(ms, 500) : ms)); };

function fit() {
  const k = Math.min(innerWidth / 1440, innerHeight / 900);
  stage.style.transform = `translate(${(innerWidth - 1440 * k) / 2}px, ${(innerHeight - 900 * k) / 2}px) scale(${k})`;
}
addEventListener('resize', fit); fit();

/* ---------- badges and kits ---------- */
function crestInner(b) {
  const id = 'c' + ++uid, shape = SHAPES[b.shape];
  return `<defs><clipPath id="${id}"><path d="${shape}"/></clipPath></defs><g clip-path="url(#${id})"><rect width="100" height="120" fill="${b.c1}"/><path d="${PATTERNS[b.pattern]}" fill="${b.c2}"/></g><path d="${shape}" fill="none" stroke="#fff" stroke-width="9" stroke-linejoin="round"/><path d="${shape}" fill="none" stroke="#10223F" stroke-width="4.5" stroke-linejoin="round"/><circle cx="50" cy="58" r="26" fill="#fff" stroke="#10223F" stroke-width="3"/><path d="${ICONS[b.icon]}" transform="translate(50 58)" fill="#10223F" fill-rule="evenodd"/>`;
}
const crest = (b, h) => `<svg width="${h * 5 / 6}" height="${h}" viewBox="-5 -4 110 128" aria-hidden="true" style="flex:none">${crestInner(b)}</svg>`;
const fillCrests = () => stage.querySelectorAll('svg[data-crest]').forEach((el) => { el.setAttribute('viewBox', '-5 -4 110 128'); el.innerHTML = crestInner(G.teams[+el.dataset.crest].badge); });

// Shirt patterns are drawn large and cut to the shape of the shirt
const DESIGNS = {
  Plain: '', Stripes: 'M15 0h3.4v48H15ZM22.3 0h3.4v48h-3.4ZM29.6 0H33v48h-3.4Z', Hoops: 'M0 14h48v3.4H0ZM0 20.8h48v3.4H0ZM0 27.6h48V31H0Z',
  Halves: 'M24 0h24v48H24Z', Sash: 'M8 10H19L38 29V36H33Z', Sleeves: 'M0 0H14.6L15.4 22V48H0ZM48 0H33.4L32.6 22V48H48Z', 'Chest band': 'M15 18H33V23H15Z',
};
const SHIRT = 'M19.5 13.4Q24 16 28.5 13.4L34 15.3Q36.6 16.3 37.6 18.8L40.2 25.2L35.4 27.2L33 22.4V28.4Q24 30 15 28.4V22.4L12.6 27.2L7.8 25.2L10.4 18.8Q11.4 16.3 14 15.3Z';
const ARMS_UP = 'M19.5 13.4Q24 16 28.5 13.4L32.6 14.8L38 6.6L42.6 9.4L37 19.6Q35.6 22 33 22.6V28.4Q24 30 15 28.4V22.6Q12.4 22 11 19.6L5.4 9.4L10 6.6L15.4 14.8Z';
// Everyone is the same little figure, so nobody is meant to be a portrait of the real player
const SKIN = '#D39A6E', HAIR = '#3A261B';
const lightness = (hex) => { const n = parseInt(hex.slice(1), 16); return (n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11; };
const pale = (hex) => lightness(hex) > 165;
const edge = (kit) => (lightness(kit.c1) < 60 ? '#B9C9E4' : '#0C1830');
const number = (num, kit, size = 12.5) => `<text x="24" y="25.8" text-anchor="middle" font-family="Saira Extra Condensed, Arial Narrow, sans-serif" font-weight="800" font-size="${size}" fill="${pale(kit.c1) ? '#10223F' : '#fff'}" stroke="${pale(kit.c1) ? '#fff' : '#10223F'}" stroke-width="${['Plain', 'Sleeves'].includes(kit.design) ? 0 : 1.6}" paint-order="stroke" stroke-linejoin="round">${num}</text>`;
function shirtArt(kit, shape) {
  const id = 's' + ++uid;
  return `<clipPath id="${id}"><path d="${shape}"/></clipPath><g clip-path="url(#${id})"><path d="M0 0H48V48H0Z" fill="${kit.c1}"/><path d="${DESIGNS[kit.design]}" fill="${kit.c2}"/><path d="M28 30Q33 26 33 12H48V48H28Z" fill="#000" opacity=".1"/></g><path d="${shape}" fill="none" stroke="${edge(kit)}" stroke-width=".9" stroke-linejoin="round"/>`;
}
const faceArt = (o) => `<path d="M22 11h4v4.4q-2 1.200-4 0Z" fill="${SKIN}"/><circle cx="24" cy="7.600" r="6.200" fill="${SKIN}" stroke="${o}" stroke-width=".9"/><path d="M17.500 8.400Q16.600 .6 24 .6T30.500 8.400Q29.600 5.200 27.400 4.600Q21.500 5.600 17.500 8.400Z" fill="${HAIR}"/><circle cx="21.700" cy="8.600" r=".85" fill="#1B120C"/><circle cx="26.300" cy="8.600" r=".85" fill="#1B120C"/><path d="M22.300 11.200Q24 12.300 25.700 11.200" fill="none" stroke="#1B120C" stroke-width=".7" stroke-linecap="round"/>`;
function leg(side, kit, o) {
  const x = 24 + side * 4.300, f = 24 + side * 5.200;
  return `<g class="leg${side < 0 ? 'L' : 'R'}"><path d="M${x} 31L${f} 42.500" stroke="${o}" stroke-width="6" stroke-linecap="round"/><path d="M${x} 31L${f} 42" stroke="${SKIN}" stroke-width="4.400" stroke-linecap="round"/><path d="M${x + side * 0.500} 37.600L${f} 42" stroke="${kit.c1}" stroke-width="4.600"/><path d="M${f - 2.600} 44.600Q${f - 2.600} 41.400 ${f} 41.400T${f + 2.600} 44.600Z" fill="#1A2233" stroke="${o}" stroke-width=".5"/></g>`;
}
function fig(size, num, kit, gk) {
  const o = edge(kit);
  const hands = gk ? `<circle cx="40.800" cy="6.200" r="3.700" fill="#fff" stroke="${o}" stroke-width=".9"/><circle cx="7.200" cy="6.200" r="3.700" fill="#fff" stroke="${o}" stroke-width=".9"/>` : `<circle cx="38.600" cy="27.800" r="2.200" fill="${SKIN}" stroke="${o}" stroke-width=".7"/><circle cx="9.400" cy="27.800" r="2.200" fill="${SKIN}" stroke="${o}" stroke-width=".7"/>`;
  return `<svg class="fig" width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true" style="overflow:visible"><ellipse cx="24" cy="44.600" rx="13" ry="3.300" fill="#04101F" opacity=".45"/><ellipse cx="24" cy="44.600" rx="13" ry="3.300" fill="none" stroke="${kit.c1}" stroke-width="1.100"/>${leg(-1, kit, o)}${leg(1, kit, o)}<path d="M15.200 27.500H32.800L34 35Q29.500 36.500 25.200 35.200L24 32L22.800 35.200Q18.500 36.500 14 35Z" fill="${kit.c3}" stroke="${o}" stroke-width=".9" stroke-linejoin="round"/>${hands}${shirtArt(kit, gk ? ARMS_UP : SHIRT)}${faceArt(o)}${number(num, kit)}</svg>`;
}
const seated = (num, kit) => { const o = edge(kit); return `<svg width="58" height="58" viewBox="0 0 48 48" aria-hidden="true"><path d="M18.500 36V45M29.500 36V45" stroke="${SKIN}" stroke-width="5"/><path d="M18.500 40V45M29.500 40V45" stroke="${kit.c1}" stroke-width="5"/><rect x="14.500" y="28" width="8.600" height="9" rx="3.500" fill="${kit.c3}" stroke="${o}" stroke-width=".9"/><rect x="24.900" y="28" width="8.600" height="9" rx="3.500" fill="${kit.c3}" stroke="${o}" stroke-width=".9"/>${shirtArt(kit, SHIRT)}${faceArt(o)}${number(num, kit)}</svg>`; };
const ghost = `<svg width="60" height="60" viewBox="0 0 48 48" aria-hidden="true"><g fill="var(--line)"><ellipse cx="24" cy="43.6" rx="15" ry="4.2"/><circle cx="24" cy="6.6" r="5.4"/><path d="M17 33h14v10H17z"/><path d="${SHIRT}"/></g></svg>`;
const shirt = (num, kit, size) => `<svg width="${size}" height="${size * 0.56}" viewBox="6 11.500 36 20" aria-hidden="true">${shirtArt(kit, SHIRT)}${number(num, kit)}</svg>`;
const ballSvg = (size) => `<svg width="${size}" height="${size}" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="8.2" fill="#fff" stroke="#10223F" stroke-width=".7"/><path d="M9 5.8l3 2.2-1.1 3.5H7.1L6 8z" fill="#10223F"/><path d="M9 5.8V3M12 8l2.7-.9M10.9 11.5l1.7 2.3M7.1 11.5l-1.7 2.3M6 8l-2.7-.9" stroke="#10223F" stroke-width=".7"/><path d="M6.8 1.3L9 3l2.2-1.7zM16.9 7.2l-2.2-.1.2 3 1.6 1.2zM12.6 13.8l-1 2.8 2.6-1.4zM5.4 13.8l1 2.8-2.6-1.4zM1.1 7.2l2.2-.1-.2 3-1.6 1.2z" fill="#10223F"/></svg>`;
function paintTeams(teams) {
  const set = (k, v) => stage.style.setProperty(k, v);
  set('--h1', teams[0].kit.c1); set('--h2', teams[0].kit.c2); set('--a1', teams[1].kit.c1); set('--a2', teams[1].kit.c2);
}

// The event cards were drawn with an older figure, so swap in the current one
ART.events.knock = ART.events.knock.replace(/<svg x="65"[\s\S]*?<\/svg>/, fig(146, 7, { c1: '#E14A1F', c2: '#fff', c3: '#fff', design: 'Sleeves' }).replace('<svg ', '<svg x="77" y="40" '));

/* ---------- asking the player something ---------- */
// Draws a screen and waits for a click on anything with data-v
function ask(html) {
  const keep = document.activeElement?.dataset?.v;
  stage.innerHTML = html; if (G) fillCrests();
  if (keep) stage.querySelector(`[data-v="${CSS.escape(keep)}"]`)?.focus({ preventScroll: true });
  return clicked(stage);
}
function clicked(root) {
  const s = session;
  return new Promise((go) => {
    root.onclick = (e) => {
      const b = e.target.closest('[data-v]');
      if (!b || b.disabled || s !== session) return;
      e.stopPropagation(); root.onclick = null; beep('tap'); go(b.dataset.v);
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
let audio = null, sound = true;
function beep(kind) {
  if (!sound) return;
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    const t = audio.currentTime, out = audio.createGain(); out.connect(audio.destination);
    const tone = (f, at, len, vol, type = 'sine', to = f) => { const o = audio.createOscillator(), g = audio.createGain(); o.type = type; o.frequency.setValueAtTime(f, t + at); o.frequency.exponentialRampToValueAtTime(to, t + at + len); g.gain.setValueAtTime(vol, t + at); g.gain.exponentialRampToValueAtTime(0.001, t + at + len); o.connect(g).connect(out); o.start(t + at); o.stop(t + at + len); };
    const roar = (len, vol, freq) => { const n = audio.sampleRate * len, buf = audio.createBuffer(1, n, audio.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / n); const s = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.6; g.gain.value = vol; s.buffer = buf; s.connect(f).connect(g).connect(out); s.start(); };
    if (kind === 'tap') tone(520, 0, 0.05, 0.04, 'triangle');
    if (kind === 'kick') tone(170, 0, 0.14, 0.35, 'sine', 50);
    if (kind === 'whistle') { tone(2300, 0, 0.16, 0.05, 'square'); tone(2350, 0.2, 0.4, 0.05, 'square'); }
    if (kind === 'goal') roar(2.6, 0.5, 900);
    if (kind === 'groan') roar(1.1, 0.25, 380);
    if (kind === 'card') tone(300, 0, 0.25, 0.08, 'triangle', 900);
  } catch { sound = false; }
}
