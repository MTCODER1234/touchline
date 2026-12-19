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
const crest = (b, h) => `<svg width="${h * 5 / 6}" height="${h}" viewBox="0 0 100 120" aria-hidden="true" style="flex:none">${crestInner(b)}</svg>`;
const fillCrests = () => stage.querySelectorAll('svg[data-crest]').forEach((el) => { el.innerHTML = crestInner(G.teams[+el.dataset.crest].badge); });

const DESIGNS = {
  Plain: '', Stripes: 'M15.5 12h3.4v17h-3.4ZM22.3 12h3.4v17h-3.4ZM29.1 12h3.4v17h-3.4Z', Hoops: 'M14.5 12.5h19V16h-19ZM14.5 19.5h19V23h-19ZM14.5 26h19v3h-19Z',
  Halves: 'M24 12h9.5v17H24Z', Sash: 'M14.5 12H19L33.5 23v6L14.5 15.5Z', Sleeves: 'M14.5 13.7L10 16L7 25L12 27L14.5 22.8ZM33.5 13.7L38 16L41 25L36 27L33.5 22.8Z', 'Chest band': 'M14.5 17h19v5h-19Z',
};
const SHIRT = 'M18 12H30L38 16L41 25L36 27L33.5 22.5V29H14.5V22.5L12 27L7 25L10 16Z';
const ARMS_UP = 'M18 12H30L35 14.5L40 7L44.5 10L38 21L33.5 21.5V29H14.5V21.5L10 21L3.5 10L8 7L13 14.5Z';
const lightness = (hex) => { const n = parseInt(hex.slice(1), 16); return (n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11; };
const pale = (hex) => lightness(hex) > 165;
const edge = (kit) => (lightness(kit.c1) < 60 ? '#B9C9E4' : '#0C1830');
const number = (num, kit, size = 14) => `<text x="24" y="26.2" text-anchor="middle" font-family="Saira Extra Condensed, Arial Narrow, sans-serif" font-weight="800" font-size="${size}" fill="${pale(kit.c1) ? '#10223F' : '#fff'}" stroke="${pale(kit.c1) ? '#fff' : '#10223F'}" stroke-width="${['Plain', 'Sleeves'].includes(kit.design) ? 0 : 1.6}" paint-order="stroke" stroke-linejoin="round">${num}</text>`;
function fig(size, num, kit, gk) {
  const o = edge(kit), gloves = gk ? `<circle cx="41.5" cy="6.5" r="3.6" fill="#fff" stroke="${o}"/><circle cx="6.5" cy="6.5" r="3.6" fill="#fff" stroke="${o}"/>` : '';
  const design = gk && kit.design === 'Sleeves' ? '' : DESIGNS[kit.design];
  return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true" style="overflow:visible"><ellipse cx="24" cy="43.6" rx="15" ry="4.2" fill="${kit.c1}" stroke="${o}"/><ellipse cx="24" cy="43.6" rx="15" ry="4.2" fill="#000" opacity=".35"/><path d="M17 33h5.4v10H17zM25.6 33H31v10h-5.4z" fill="${kit.c1}" stroke="${o}" stroke-width=".5"/><path d="M14.5 28H33.5L34 36H25L24 33.5L23 36H14Z" fill="${kit.c3}" stroke="${o}" stroke-width=".8"/><path d="${gk ? ARMS_UP : SHIRT}" fill="${kit.c1}"/><path d="${design}" fill="${kit.c2}"/><path d="${gk ? ARMS_UP : SHIRT}" fill="none" stroke="${o}" stroke-linejoin="round"/>${gloves}<circle cx="24" cy="6.6" r="5.4" fill="#F3CDAE" stroke="${o}"/>${number(num, kit)}</svg>`;
}
const seated = (num, kit) => `<svg width="58" height="58" viewBox="0 0 48 48" aria-hidden="true"><path d="M18 14H30L37 18L38 30L33 31L32.5 24V33H15.5V24L15 31L10 30L11 18Z" fill="${kit.c1}" stroke="${edge(kit)}" stroke-linejoin="round"/><rect x="14.5" y="31" width="8.6" height="7" rx="3" fill="${kit.c3}" stroke="${edge(kit)}"/><rect x="24.9" y="31" width="8.6" height="7" rx="3" fill="${kit.c3}" stroke="${edge(kit)}"/><path d="M16.5 38h4.6v8h-4.6zM26.9 38h4.6v8h-4.6z" fill="${kit.c1}"/><circle cx="24" cy="8" r="5.6" fill="#F3CDAE" stroke="${edge(kit)}"/>${number(num, kit, 13)}</svg>`;
const ghost = `<svg width="60" height="60" viewBox="0 0 48 48" aria-hidden="true"><g fill="var(--line)"><ellipse cx="24" cy="43.6" rx="15" ry="4.2"/><circle cx="24" cy="6.6" r="5.4"/><path d="M17 33h14v10H17z"/><path d="${SHIRT}"/></g></svg>`;
const shirt = (num, kit, size) => `<svg width="${size}" height="${size * 0.72}" viewBox="5 10 38 21" aria-hidden="true"><path d="${SHIRT}" fill="${kit.c1}"/><path d="${DESIGNS[kit.design]}" fill="${kit.c2}"/><path d="${SHIRT}" fill="none" stroke="${edge(kit)}" stroke-width=".8" stroke-linejoin="round"/>${number(num, kit, 13)}</svg>`;
const ballSvg = (size) => `<svg width="${size}" height="${size}" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="8.2" fill="#fff" stroke="#10223F" stroke-width=".7"/><path d="M9 5.8l3 2.2-1.1 3.5H7.1L6 8z" fill="#10223F"/><path d="M9 5.8V3M12 8l2.7-.9M10.9 11.5l1.7 2.3M7.1 11.5l-1.7 2.3M6 8l-2.7-.9" stroke="#10223F" stroke-width=".7"/><path d="M6.8 1.3L9 3l2.2-1.7zM16.9 7.2l-2.2-.1.2 3 1.6 1.2zM12.6 13.8l-1 2.8 2.6-1.4zM5.4 13.8l1 2.8-2.6-1.4zM1.1 7.2l2.2-.1-.2 3-1.6 1.2z" fill="#10223F"/></svg>`;
function paintTeams(teams) {
  const set = (k, v) => stage.style.setProperty(k, v);
  set('--h1', teams[0].kit.c1); set('--h2', teams[0].kit.c2); set('--a1', teams[1].kit.c1); set('--a2', teams[1].kit.c2);
}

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
