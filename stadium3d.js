/* ---------- paper 3D for the shot screens ---------- */
// A small hand made 3D view. The stadium, pitch and goal are flat coloured shapes drawn in perspective on a canvas,
// and the players, keeper's gloves and ball are 2D cut-outs that always face the camera.
// Units are metres. x runs across the goal (right is +), y is up, z runs towards the goal, and the goal line is z = 0.
const PPM = 94.26, POST = 3.66, BAR = 2.44, NEAR = 0.35; // PPM: goal pixels per metre in the shot maths, where the goal is 690 by 230
const v3 = (x, y, z) => ({ x, y, z });
const sub3 = (a, b) => v3(a.x - b.x, a.y - b.y, a.z - b.z), add3 = (a, b) => v3(a.x + b.x, a.y + b.y, a.z + b.z), mul3 = (a, k) => v3(a.x * k, a.y * k, a.z * k);
const dot3 = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z, cross3 = (a, b) => v3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
const norm3 = (a) => { const l = Math.hypot(a.x, a.y, a.z) || 1; return v3(a.x / l, a.y / l, a.z / l); };
const lerp3 = (a, b, t) => v3(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t);

// A board square seen from the team attacking it, in metres from the middle of the goal
function boardToPitch(c, t) {
  const ahead = t ? c.x + 1 : COLS - c.x, across = t ? c.y - 5 : 5 - c.y;
  return { x: clamp(-across * 4.6, -30, 30), z: -(2.6 + ahead * 5.8) };
}

// A pinhole camera. project gives stage coordinates and the size of one metre there (s)
function camera3(pos, look, F = 1100, cx = 720, cy = 370) {
  const f = norm3(sub3(look, pos)), r = norm3(cross3(v3(0, 1, 0), f)), u = cross3(f, r);
  const toCam = (p) => { const d = sub3(p, pos); return v3(dot3(d, r), dot3(d, u), dot3(d, f)); };
  const proj = (c) => ({ x: cx + (F * c.x) / c.z, y: cy - (F * c.y) / c.z, s: F / c.z, z: c.z });
  return {
    pos, f, r, u, F, cx, cy, toCam, proj, project: (p) => proj(toCam(p)),
    // Where a point on the screen lands on the plane of the goal
    onGoal(sx, sy) {
      const dx = (sx - cx) / F, dy = (cy - sy) / F, w = add3(add3(mul3(r, dx), mul3(u, dy)), f), t = -pos.z / (Math.abs(w.z) > 1e-6 ? w.z : 1e-6);
      return { x: pos.x + w.x * t, y: pos.y + w.y * t, ok: t > 0 };
    },
  };
}
// Cuts a shape where it passes behind the camera
function clip3(cs) {
  const out = [];
  for (let i = 0; i < cs.length; i++) {
    const a = cs[i], b = cs[(i + 1) % cs.length], ain = a.z >= NEAR, bin = b.z >= NEAR;
    if (ain) out.push(a);
    if (ain !== bin) out.push(lerp3(a, b, (NEAR - a.z) / (b.z - a.z)));
  }
  return out;
}
function poly3(ctx, cam, pts, fill) {
  const c = clip3(pts.map(cam.toCam));
  if (c.length < 3) return;
  ctx.beginPath();
  c.forEach((p, i) => { const q = cam.proj(p); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); });
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
// A painted line on the grass, w metres wide
function stripe3(ctx, cam, a, b, w, fill) {
  const d = norm3(sub3(b, a)), n = mul3(v3(-d.z, 0, d.x), w / 2);
  poly3(ctx, cam, [add3(a, n), add3(b, n), sub3(b, n), sub3(a, n)], fill);
}
function arc3(ctx, cam, c, r, from, to, keep, fill) {
  const n = 40;
  for (let i = 0; i < n; i++) {
    const a = from + ((to - from) * i) / n, b = from + ((to - from) * (i + 1)) / n;
    const p = v3(c.x + Math.cos(a) * r, 0.01, c.z + Math.sin(a) * r), q = v3(c.x + Math.cos(b) * r, 0.01, c.z + Math.sin(b) * r);
    if (keep(p) && keep(q)) stripe3(ctx, cam, p, q, 0.12, fill);
  }
}

// The part of the stage that shows on this screen, which is wider than 1440 by 900 on wide screens
function visibleBox() {
  fit(); // the stage may still have the size of the screen before
  const r = stage.getBoundingClientRect(), k = r.width / 1440 || 1;
  const x0 = Math.max(-700, -r.left / k), y0 = Math.max(-500, -r.top / k), x1 = Math.min(2140, (innerWidth - r.left) / k), y1 = Math.min(1400, (innerHeight - r.top) / k);
  return { x0, y0, w: x1 - x0, h: y1 - y0, k };
}
function canvasFor(box, h = box.h) {
  const c = document.createElement('canvas'), px = Math.min(box.k * Math.min(devicePixelRatio || 1, 1.5), 2600 / box.w);
  c.width = Math.ceil(box.w * px); c.height = Math.ceil(h * px);
  const ctx = c.getContext('2d');
  ctx.setTransform(px, 0, 0, px, -box.x0 * px, -box.y0 * px);
  return { c, ctx, px };
}

// The cut-outs: SVG drawings turned into pictures once, then reused
const SPRITES = new Map();
function sprite(key, svg, src = null) {
  if (SPRITES.has(key)) return SPRITES.get(key);
  const img = new Image();
  img.src = src || 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.includes('xmlns') ? svg : svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"'));
  const ready = (img.decode ? img.decode() : new Promise((go) => { img.onload = go; })).catch(() => {});
  const out = { img, ready };
  SPRITES.set(key, out);
  return out;
}
// A team's crest as a picture, for the banners: the real badge if the crests folder is there, otherwise the drawn one
function crestSprite(b) {
  if (!b) return null;
  if (b.img && realCrests) return sprite('crest' + b.img, null, b.img);
  return sprite('crest' + JSON.stringify(b), `<svg width="220" height="256" viewBox="-5 -4 110 128">${crestInner(b)}</svg>`);
}
const manSprite = (num, kit) => sprite(`man${num}${JSON.stringify(kit)}`, floatFig(200, num, kit));
// The match ball: your own ball pictures from the crests folder (the star ball for Champions League games), or the drawn one
const ballFile = () => (realCrests ? (G?.cup ? 'crests/ball-cl.png' : 'crests/ball.png') : null);
const ballSprite = () => { const f = ballFile(); return sprite('ball' + (f || ''), ballSvg(120), f); };
// Draws the ball as a real sphere. Each pixel of the ball works out which point of the ball it is looking at,
// turns that point by the ball's spin, and takes its colour from the ball picture (front half and back half),
// then lights it from the top left. Only the ball's own few thousand pixels are worked out, so it costs very little
const ballTex = new WeakMap(), ballCan = document.createElement('canvas'), ballCtx = ballCan.getContext('2d', { willReadFrequently: true });
function texOf(img) {
  let t = ballTex.get(img);
  if (!t) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.drawImage(img, 0, 0, 128, 128); try { t = x.getImageData(0, 0, 128, 128).data; } catch { t = null; } ballTex.set(img, t); }
  return t;
}
function drawBall3D(c, img, x, y, r, spin) {
  if (r < 0.5) return;
  const tex = texOf(img), S = Math.max(8, Math.min(96, Math.ceil(r * 2 * Math.min(2, devicePixelRatio || 1))));
  if (!tex) { c.drawImage(img, x - r, y - r, 2 * r, 2 * r); return; }
  if (ballCan.width !== S) { ballCan.width = ballCan.height = S; }
  const out = ballCtx.createImageData(S, S), o = out.data, a = spin, b = spin * 0.63 + 0.4;
  const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), half = S / 2;
  for (let j = 0; j < S; j++) {
    const ny = (j + 0.5 - half) / half;
    for (let i = 0; i < S; i++) {
      const nx = (i + 0.5 - half) / half, d = nx * nx + ny * ny;
      if (d >= 1) continue;
      const nz = Math.sqrt(1 - d);
      // turn the point: round the up axis by a, then round the side axis by b
      const x1 = nx * ca + nz * sa, z1 = -nx * sa + nz * ca, y2 = ny * cb - z1 * sb, z2 = ny * sb + z1 * cb;
      const u = z2 >= 0 ? x1 : -x1, tx = Math.min(127, ((u * 0.9 + 1) * 64) | 0), ty = Math.min(127, ((y2 * 0.9 + 1) * 64) | 0), k = (ty * 128 + tx) * 4;
      const light = 0.62 + 0.5 * Math.max(0, -0.45 * nx - 0.5 * ny + 0.74 * nz), shine = Math.pow(Math.max(0, -0.38 * nx - 0.45 * ny + 0.81 * nz), 24) * 120;
      const p = (j * S + i) * 4;
      o[p] = Math.min(255, tex[k] * light + shine); o[p + 1] = Math.min(255, tex[k + 1] * light + shine); o[p + 2] = Math.min(255, tex[k + 2] * light + shine);
      o[p + 3] = d > 0.92 ? Math.max(0, (1 - d) / 0.08) * 255 : 255;
    }
  }
  ballCtx.putImageData(out, 0, 0);
  c.drawImage(ballCan, x - r, y - r, 2 * r, 2 * r);
}
const glovesSprite = (kit) => sprite(`gloves${JSON.stringify(kit)}`, gloves(kit));

/* The stadium, drawn once per shot into pictures that are reused every frame:
   bg holds the sky, stands, still fans, ad boards and the pitch; crowd holds the fans who bounce, in two groups */
const BRANDS = [['Fizzaroo', '#FF8A1F', '#fff'], ['Glidewing', '#1E7FC8', '#fff'], ['Wombat Burgers', '#7A3A12', '#FFE3B0'], ['Dotwise', '#001530', '#fff'], ['Boltzee', '#F9E11E', '#0C1226'], ['Kickaroo', '#E1261C', '#fff'], ['Snaplet', '#5B2BB5', '#fff']];
function buildStadium(cam, box, { night, home, away, teams = null, cl = false }) {
  const bg = canvasFor(box);
  let ctx = bg.ctx; // the banners are drawn on the bouncing crowd pictures instead, so they move with the fans
  // A closed roof over everything, like a big modern stadium: pale steel by day, dark with lights at night
  const sky = ctx.createLinearGradient(0, box.y0, 0, box.y0 + box.h * 0.6);
  sky.addColorStop(0, night ? '#151C2E' : '#C3CCD6'); sky.addColorStop(1, night ? '#27324C' : '#E6EAEE');
  ctx.fillStyle = sky; ctx.fillRect(box.x0, box.y0, box.w, box.h);

  // Each stand climbs in three tiers, split by bright ribbon boards, with a steel roof hanging over the top
  const TIERS = [[0, 0.9, 11, 7.5, 12], [11, 9, 20, 15, 9], [20, 16.4, 31, 24, 11]]; // depth and height where each tier starts and ends, and rows of fans
  const ends = [
    { pt: (d, h, l) => v3(l, h, 7 + d), len: [-74, 74], team: 0 },
    { pt: (d, h, l) => v3(l, h, -112 - d), len: [-74, 74], team: 1 },
  ];
  const sides = [
    { pt: (d, h, l) => v3(-37 - d, h, l), len: [-112, 7], team: -1 },
    { pt: (d, h, l) => v3(37 + d, h, l), len: [-112, 7], team: -1 },
  ];
  const seat = night ? '#17213D' : '#24365F', seat2 = night ? '#1D2A4C' : '#2C416F', wall = night ? '#0E1426' : '#3A4A66', steel = night ? '#2B3550' : '#D5DBE2', truss = night ? '#3E4A68' : '#9AA6B3';
  const band = (st, d0, h0, d1, h1, fill, l0 = st.len[0], l1 = st.len[1]) => poly3(ctx, cam, [st.pt(d0, h0, l0), st.pt(d0, h0, l1), st.pt(d1, h1, l1), st.pt(d1, h1, l0)], fill);
  // Words written along a board, as long as it faces the camera well enough to read
  const words = (a, b, hgt, text, ink, font = 800) => {
    let pa = cam.project(a), pb = cam.project(b);
    if (pa.z < NEAR || pb.z < NEAR) return;
    if (pb.x < pa.x) [pa, pb] = [pb, pa];
    const s = (pa.s + pb.s) / 2, w = Math.hypot(pb.x - pa.x, pb.y - pa.y);
    if (s * hgt < 5) return;
    ctx.save(); ctx.translate((pa.x + pb.x) / 2, (pa.y + pb.y) / 2); ctx.rotate(Math.atan2(pb.y - pa.y, pb.x - pa.x));
    ctx.fillStyle = ink; ctx.font = `${font} ${Math.min(s * hgt * 0.7, w / (text.length * 0.45))}px "Saira Extra Condensed", "Arial Narrow", sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, 0); ctx.restore();
  };
  const T = teams || [{ name: '', kit: home }, { name: '', kit: away }];
  for (const st of [...ends, ...sides]) {
    for (const [d0, h0, d1, h1] of TIERS) band(st, d0, h0, d1, h1, seat);
    for (const [d0, h0, d1, h1] of TIERS) for (let k = 1; k < 4; k++) { const a = k / 4, d = d0 + (d1 - d0) * a, h = h0 + (h1 - h0) * a; band(st, d, h, d + 0.25, h + 0.17, seat2); }
    // The ribbon boards between the tiers glow white with the names of the two clubs
    [[11, 7.5, 9], [20, 15, 16.4]].forEach(([d, h0, h1], i) => {
      band(st, d, h0, d, h1, night ? '#DDE6F5' : '#F4F6F9');
      if (T[0].name) for (let l = st.len[0] + 6, j = i; l < st.len[1] - 6; l += 24, j++) words(st.pt(d - 0.05, (h0 + h1) / 2, l), st.pt(d - 0.05, (h0 + h1) / 2, l + 18), h1 - h0, T[j % 2].name.toUpperCase(), '#13245A', 700);
    });
    band(st, 31, 24, 31, 29.5, wall);
    band(st, 31, 29.5, 2, 31.6, steel);
    // Steel beams under the roof
    ctx.strokeStyle = truss; ctx.lineWidth = 1.5;
    for (let l = st.len[0]; l <= st.len[1]; l += 7) {
      for (const [p, q] of [[st.pt(31, 29.5, l), st.pt(2, 31.6, l)], [st.pt(31, 29.5, l), st.pt(16, 30.6, l + 3.5)], [st.pt(16, 30.6, l + 3.5), st.pt(2, 31.6, l)]]) {
        const a = cam.toCam(p), b = cam.toCam(q); if (a.z < NEAR || b.z < NEAR) continue;
        const pa = cam.proj(a), pb = cam.proj(b); ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke();
      }
    }
    // A video ribbon hangs from the roof edge all the way round
    band(st, 3, 27.4, 3, 30.2, '#0B1B4D');
    if (T[0].name) for (let l = st.len[0] + 4, j = 0; l < st.len[1] - 4; l += 20, j++) {
      // In the Champions League every third panel shows the competition's logo
      const logo = cl && j % 3 === 2 ? sprite('cl-logo', null, 'crests/ucl-logo-white.png') : null;
      if (logo && logo.img.complete && logo.img.naturalWidth) { const q = cam.project(st.pt(2.9, 28.8, l + 7)); if (q.z > NEAR) { const hh = q.s * 2.6; ctx.drawImage(logo.img, q.x - hh * 0.54, q.y - hh / 2, hh * 1.08, hh); } }
      else words(st.pt(2.9, 28.8, l), st.pt(2.9, 28.8, l + 14), 2.8, T[j % 2].name.toUpperCase(), '#FFFFFF');
    }
  }
  // Lights along the roof edges
  for (const st of [...ends, ...sides]) for (let l = st.len[0] + 6; l < st.len[1]; l += 10) {
    const q = cam.project(st.pt(4, 31.2, l)); if (q.z < NEAR || q.s < 0.4) continue;
    const g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, q.s * 6);
    g.addColorStop(0, night ? 'rgba(255,255,235,.85)' : 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(q.x - q.s * 6, q.y - q.s * 6, q.s * 12, q.s * 12);
  }

  // Banners the fans hold up: a long one across the front of each end with the club's name, and a giant flag with its crest
  const banners = [];
  ends.forEach((st, e) => {
    const team = T[st.team], kit = team.kit;
    banners.push({ st, d0: 0.5, d1: 2.4, l0: -20, l1: 20, draw: () => {
      band(st, 0.5, 1.3, 2.4, 2.5, kit.c1, -20, 20);
      if (team.name) words(st.pt(1.45, 1.9, -18), st.pt(1.45, 1.9, 18), 1.9, team.name.toUpperCase(), lightness(kit.c1) < 60 ? '#FFFFFF' : kit.c2 === '#FFFFFF' ? '#10223F' : kit.c2);
    } });
    banners.push({ st, d0: 12, d1: 18.5, l0: -9, l1: 9, draw: () => {
      band(st, 12, 9.6, 18.5, 13.9, '#F4F6F8', -9, 9);
      band(st, 12, 9.6, 13.2, 10.4, kit.c1, -9, 9); band(st, 17.3, 13.1, 18.5, 13.9, kit.c1, -9, 9);
      const img = crestSprite(team.badge), q = cam.project(st.pt(15.25, 11.75, 0)), a = cam.project(st.pt(15.25, 11.75, -6)), b = cam.project(st.pt(15.25, 11.75, 6));
      if (img && img.img.complete && img.img.naturalWidth && q.z > NEAR) { const h = Math.abs(cam.project(st.pt(12.6, 10, 0)).y - cam.project(st.pt(17.9, 13.5, 0)).y) * 0.9, w = Math.min(Math.abs(b.x - a.x), h * (img.img.naturalWidth / img.img.naturalHeight)); ctx.drawImage(img.img, q.x - w / 2, q.y - h / 2, w, h); }
    } });
  });
  // Smaller flags with the crests down the sides
  sides.forEach((st, si) => {
    for (let i = 0; i < 6; i++) {
      const team = T[(i + si) % 2], l = -100 + i * 18, d = 13 + (i % 2) * 6;
      banners.push({ st, d0: d - 1.5, d1: d + 1.5, l0: l, l1: l + 6, draw: () => {
        const h = 9 + (d - 11) * 0.66; band(st, d - 1.5, h - 1, d + 1.5, h + 1, team.kit.c1, l, l + 6);
        const img = crestSprite(team.badge), q = cam.project(st.pt(d, h, l + 3)); if (!img || !img.img.complete || !img.img.naturalWidth || q.z < NEAR) return;
        const sz = q.s * 1.9; ctx.drawImage(img.img, q.x - sz * 0.45, q.y - sz / 2, sz * 0.9, sz);
      } });
    }
  });

  // More crest flags held up all round: rows of them in the bottom and top tiers of both ends and both sides
  const hAt = (d) => { for (const [d0, h0, d1, h1] of TIERS) if (d >= d0 && d <= d1) return h0 + ((h1 - h0) * (d - d0)) / (d1 - d0); return 0; };
  // A flag held up straight by the fans, facing the pitch: the club colour with stripes and its crest in the middle
  const flag = (st, d, l, w, team, tall = 4) => banners.push({ st, d0: d - 0.5, d1: d + tall * 1.3, l0: l, l1: l + w, draw: () => {
    const kit = team.kit, y0 = hAt(d) + 0.6, y1 = y0 + tall, quad = (a, b, fill) => poly3(ctx, cam, [st.pt(d, a, l), st.pt(d, a, l + w), st.pt(d, b, l + w), st.pt(d, b, l)], fill);
    quad(y0, y1, kit.c1); quad(y0, y0 + tall * 0.13, kit.c2); quad(y1 - tall * 0.13, y1, kit.c2);
    const img = crestSprite(team.badge), q = cam.project(st.pt(d, (y0 + y1) / 2, l + w / 2)); if (!img || !img.img.complete || !img.img.naturalWidth || q.z < NEAR || q.s < 1) return;
    const hh = Math.abs(cam.project(st.pt(d, y0, l + w / 2)).y - cam.project(st.pt(d, y1, l + w / 2)).y) * 0.68, ww = Math.min(hh * (img.img.naturalWidth / img.img.naturalHeight), Math.abs(cam.project(st.pt(d, y0, l)).x - cam.project(st.pt(d, y0, l + w)).x) * 0.8);
    if (hh > 2) ctx.drawImage(img.img, q.x - ww / 2, q.y - hh / 2, ww, hh);
  } });
  // The same shuffle every time for this pair of teams: flags nudged off their even spacing, a few left out, none touching
  let seed = [...(T[0].name || '') + (T[1].name || '')].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 11);
  const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296, jig = (d, l, w, team, gap) => { if (rnd() > 0.16) flag(st0, d + (rnd() - 0.5) * 1.4, l + (rnd() - 0.5) * gap, w, team); };
  let st0;
  ends.forEach((st) => {
    st0 = st; const team = T[st.team];
    for (const l of [-66, -52, -38, 28, 42, 56]) jig(5.5, l, 9, team, 4);
    for (const l of [-60, -42, -24, 14, 32, 50]) jig(25, l, 10, team, 7);
    jig(15, -30, 9, team, 6); jig(15, 20, 9, team, 6);
  });
  sides.forEach((st, si) => {
    st0 = st;
    for (let i = 0; i < 7; i++) jig(5.5, -108 + i * 16, 8, T[(i + si + 1) % 2], 7);
    for (let i = 0; i < 6; i++) jig(25, -104 + i * 19, 9, T[(i + si) % 2], 9);
  });

  // Fans: a body and a head each, in rows up every tier. Two in five sit still, the rest bounce. Each end is mostly its own club's colours
  const crowdTop = box.y0, layers = [0, 1].map(() => canvasFor(box));
  const grey = night ? '#2B3756' : '#3D5682', mix = (kit) => [kit.c1, kit.c1, kit.c1, kit.c2, grey];
  const skins = ['#F3CDAE', '#EBBB95', '#D9A077', '#A86B43', '#6E4329'];
  let n = 0, lowest = box.y0;
  for (const st of [...ends, ...sides]) {
    const shirts = st.team < 0 ? [...mix(T[0].kit), ...mix(T[1].kit)] : [...mix(T[st.team].kit), ...mix(T[st.team].kit), T[1 - st.team].kit.c1];
    const covered = banners.filter((b) => b.st === st);
    for (let ti = TIERS.length - 1; ti >= 0; ti--) {
      const [d0, h0, d1, h1, rows] = TIERS[ti];
      for (let row = rows - 1; row >= 0; row--) {
        const s = (row + 0.5) / rows, d = d0 + (d1 - d0) * s, h = h0 + (h1 - h0) * s;
        for (let l = st.len[0]; l <= st.len[1]; l += 0.95) {
          n++;
          const ll = l + (row % 2) * 0.5;
          if (covered.some((b) => d >= b.d0 && d <= b.d1 && ll >= b.l0 && ll <= b.l1)) continue;
          const q = cam.project(add3(st.pt(d, h, ll), v3(0, 0.55, 0)));
          if (q.z < NEAR || q.s < 1.2 || q.x < box.x0 - 20 || q.x > box.x0 + box.w + 20 || q.y < box.y0 - 20 || q.y > box.y0 + box.h + 20) continue;
          const g = (n * 7 + 3) % 5, c = g < 2 ? ctx : layers[g < 4 ? 0 : 1].ctx, w = q.s * 0.42, hh = q.s * 0.34;
          c.globalAlpha = 1 - (ti / 3) * (night ? 0.35 : 0.25);
          c.fillStyle = shirts[n % shirts.length]; c.fillRect(q.x - w / 2, q.y, w, hh);
          c.fillStyle = skins[(n * 3) % skins.length]; c.beginPath(); c.arc(q.x, q.y - q.s * 0.07, q.s * 0.14, 0, 7); c.fill();
          if (n % 9 === 0) { c.strokeStyle = shirts[(n + 2) % shirts.length]; c.lineWidth = q.s * 0.09; c.beginPath(); c.moveTo(q.x - w * 0.4, q.y); c.lineTo(q.x - w * 0.7, q.y - q.s * 0.45); c.stroke(); }
          c.globalAlpha = 1; lowest = Math.max(lowest, q.y + hh);
        }
      }
    }
  }
  // Club flags on poles, waved by fans in the bouncing groups so they bob up and down with them
  const shade = night ? 0.7 : 0.8; // flags and banners are toned down like the fans, so the dark stand shows through a little
  const poleFlag = (c, st, d, l, team, k) => {
    const h = hAt(d) + 1, dir = k % 2 ? 1 : -1, W = 4, top = h + 4.4, bot = h + 1.8, kit = team.kit;
    const base = cam.project(st.pt(d, h, l)), tip = cam.project(st.pt(d, top, l));
    if (base.z < NEAR || base.s < 1.3 || tip.x < box.x0 - 60 || tip.x > box.x0 + box.w + 60 || tip.y > box.y0 + box.h) return;
    const edge = (y, u) => cam.project(st.pt(d + Math.sin(u * 4.2 + k) * 0.45 * u, y + Math.sin(u * 3 + k) * 0.12 * u, l + u * W * dir));
    const cloth = (y0, y1, fill) => { const us = [0, 0.25, 0.5, 0.75, 1], pts = [...us.map((u) => edge(y1, u)), ...us.reverse().map((u) => edge(y0, u))]; c.fillStyle = fill; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.closePath(); c.fill(); };
    c.globalAlpha = shade; c.strokeStyle = '#DDE2E8'; c.lineWidth = Math.max(1, base.s * 0.07); c.beginPath(); c.moveTo(base.x, base.y); c.lineTo(tip.x, tip.y); c.stroke();
    const f = (top - bot) / 2.6; cloth(bot, top, kit.c1); cloth(bot + 0.72 * f, top - 0.72 * f, kit.c2); cloth(bot + 0.88 * f, top - 0.88 * f, kit.c1);
    const img = crestSprite(team.badge), mid = edge((top + bot) / 2, 0.5), hh = Math.abs(edge(top, 0.5).y - edge(bot, 0.5).y) * 0.78;
    if (img && img.img.complete && img.img.naturalWidth && hh > 7) { const ww = hh * (img.img.naturalWidth / img.img.naturalHeight); c.drawImage(img.img, mid.x - ww / 2, mid.y - hh / 2, ww, hh); }
    c.globalAlpha = 1;
  };
  let fk = 0;
  for (const st of [...ends, ...sides]) {
    const near = banners.filter((b) => b.st === st);
    for (const [d, step, off] of [[3.4, 12, 0], [15.5, 14, 6], [26.5, 13, 3]]) for (let l = st.len[0] + 5 + off; l < st.len[1] - 5; l += step) {
      fk++;
      const ll = l + (rnd() - 0.5) * 5;
      if (rnd() < 0.18 || near.some((b) => d >= b.d0 - 1.5 && d <= b.d1 + 1.5 && ll >= b.l0 - 3 && ll <= b.l1 + 3)) continue;
      poleFlag(layers[fk % 2].ctx, st, d, ll, st.team < 0 ? T[fk % 2] : T[st.team], fk);
    }
  }
  // The long name banners at the very front stay still; every other banner and flag bobs with one of the two groups of fans
  banners.forEach((b, i) => { ctx = b.d0 < 3 ? bg.ctx : layers[i % 2].ctx; ctx.globalAlpha = shade; b.draw(); ctx.globalAlpha = 1; });
  ctx = bg.ctx;

  // The grass, mown in stripes, with a darker strip round the outside
  const g1 = night ? '#2E7A3D' : '#3F9A4E', g2 = night ? '#296E37' : '#378B45', out = night ? '#215A2D' : '#2F7A3C';
  poly3(ctx, cam, [v3(-80, 0, -130), v3(80, 0, -130), v3(80, 0, 7.2), v3(-80, 0, 7.2)], out);
  for (let z = -105, i = 0; z < 0; z += 5.25, i++) poly3(ctx, cam, [v3(-34, 0, z), v3(34, 0, z), v3(34, 0, z + 5.25), v3(-34, 0, z + 5.25)], i % 2 ? g1 : g2);
  // Ad boards round the pitch
  const board = (a, b, i) => {
    const [name, col, ink] = BRANDS[i % BRANDS.length], h = 0.95;
    poly3(ctx, cam, [a, b, add3(b, v3(0, h, 0)), add3(a, v3(0, h, 0))], col);
    let pa = cam.project(add3(a, v3(0, h * 0.5, 0))), pb = cam.project(add3(b, v3(0, h * 0.5, 0)));
    if (pa.z < NEAR || pb.z < NEAR) return;
    if (pb.x < pa.x) [pa, pb] = [pb, pa]; // so the name always reads left to right
    const s = (pa.s + pb.s) / 2, w = Math.hypot(pb.x - pa.x, pb.y - pa.y);
    if (s * h < 6) return;
    ctx.save(); ctx.translate((pa.x + pb.x) / 2, (pa.y + pb.y) / 2); ctx.rotate(Math.atan2(pb.y - pa.y, pb.x - pa.x));
    ctx.fillStyle = ink; ctx.font = `800 ${Math.min(s * h * 0.62, w / (name.length * 0.42))}px "Saira Extra Condensed", "Arial Narrow", sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(name, 0, 0); ctx.restore();
  };
  for (let x = -42, i = 0; x < 42; x += 6, i++) board(v3(x, 0, 4.6), v3(x + 6, 0, 4.6), i);
  for (let x = -42, i = 2; x < 42; x += 6, i++) board(v3(x + 6, 0, -109.6), v3(x, 0, -109.6), i);
  for (let z = -100, i = 3; z < 4; z += 6, i++) { board(v3(-36, 0, z + 6), v3(-36, 0, z), i); board(v3(36, 0, z), v3(36, 0, z + 6), i + 2); }

  // The lines
  const W = night ? '#E8EEF2' : '#FFFFFF', L = (a, b) => stripe3(ctx, cam, a, b, 0.12, W), G = (x, z) => v3(x, 0.01, z);
  L(G(-34, 0), G(34, 0)); L(G(-34, -105), G(-34, 0)); L(G(34, -105), G(34, 0)); L(G(-34, -52.5), G(34, -52.5));
  for (const [hw, dz] of [[9.16, 5.5], [20.16, 16.5]]) { L(G(-hw, 0), G(-hw, -dz)); L(G(hw, 0), G(hw, -dz)); L(G(-hw, -dz), G(hw, -dz)); }
  arc3(ctx, cam, v3(0, 0, -11), 9.15, Math.PI, Math.PI * 2, (p) => p.z < -16.5, W);
  arc3(ctx, cam, v3(0, 0, -52.5), 9.15, 0, Math.PI * 2, () => true, W);
  for (const z of [-11, -52.5]) { const q = cam.project(G(0, z)); if (q.z > NEAR) { ctx.fillStyle = W; ctx.beginPath(); ctx.ellipse(q.x, q.y, q.s * 0.16, q.s * 0.07, 0, 0, 7); ctx.fill(); } }
  // The other goal, far away at the other end
  ctx.strokeStyle = '#F7F9FC'; ctx.lineCap = 'round';
  for (const [p, q] of [[v3(-POST, 0, -105), v3(-POST, BAR, -105)], [v3(POST, 0, -105), v3(POST, BAR, -105)], [v3(-POST, BAR, -105), v3(POST, BAR, -105)]]) {
    const a = cam.project(p), b = cam.project(q); if (a.z < NEAR || b.z < NEAR) continue;
    ctx.lineWidth = Math.max(1, 0.13 * a.s); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  ctx.lineCap = 'butt';
  return { bg: bg.c, crowd: layers.map((l) => l.c), crowdH: Math.min(box.h, lowest - crowdTop + 30) };
}

// The goal: posts and crossbar, and a net that stretches where the ball hits it
function netPoint(p, hit, push) {
  if (!hit || !push) return p;
  const d2 = (p.x - hit.x) ** 2 + (p.y - hit.y) ** 2, k = push * Math.exp(-d2 / 1.1);
  return v3(p.x, p.y - k * 0.25, p.z + k * 1.3);
}
function drawNet3(ctx, cam, hit, t, alpha = 0.7) {
  const push = !hit ? 0 : calm.matches ? 0.25 : Math.min(1, t / 0.09) * (0.28 + 0.72 * Math.exp(-t * 2.6) * Math.cos(t * 9));
  // The net: a roof back to 1 m, a back sloping down to 2 m behind the line, and two sides
  const back = (x, v) => v3(x, BAR * (1 - v), 1 + v), roofP = (x, v) => v3(x, BAR, v);
  const sideP = (sx, zf, v) => { const zTop = zf, zBot = zf * 2; return v3(sx, BAR * (1 - v), zTop + (zBot - zTop) * v); };
  ctx.strokeStyle = `rgba(255,255,255,${alpha})`; ctx.lineWidth = 1.2;
  const path = (f, n) => { ctx.beginPath(); let on = false; for (let i = 0; i <= n; i++) { const c = cam.toCam(netPoint(f(i / n), hit, push)); if (c.z < NEAR) { on = false; continue; } const q = cam.proj(c); on ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); on = true; } ctx.stroke(); };
  for (let x = -POST; x <= POST + 0.01; x += 0.3) { path((v) => back(x, v), 8); path((v) => roofP(x, v), 3); }
  for (let v = 0; v <= 1.001; v += 0.125) path((u) => back(-POST + u * 2 * POST, v), 24);
  for (let z = 0; z <= 1.001; z += 0.25) path((u) => roofP(-POST + u * 2 * POST, z), 24);
  for (const sx of [-POST, POST]) {
    for (let z = 0; z <= 1.001; z += 0.25) path((v) => sideP(sx, z || 0.001, v), 6);
    for (let v = 0; v <= 1.001; v += 0.125) path((u) => v3(sx, BAR * (1 - v), u * (1 + v)), 4);
  }
}
function drawPosts3(ctx, cam) {
  const seg = (a, b, w) => { const pa = cam.project(a), pb = cam.project(b); if (pa.z < NEAR || pb.z < NEAR) return; ctx.lineWidth = w * (pa.s + pb.s) / 2; ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke(); };
  ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(6,14,30,.35)';
  seg(v3(-POST, 0.02, 0.05), v3(-POST + 0.4, 0.02, 0.05), 0.1);
  ctx.strokeStyle = '#F7F9FC';
  seg(v3(-POST, 0, 0), v3(-POST, BAR, 0), 0.13); seg(v3(POST, 0, 0), v3(POST, BAR, 0), 0.13); seg(v3(-POST, BAR, 0), v3(POST, BAR, 0), 0.13);
  ctx.lineCap = 'butt';
}
// The back of the frame sits behind anything in the goal, so it is drawn with the net, before the ball
function drawBackFrame3(ctx, cam) {
  const seg = (a, b, w) => { const pa = cam.project(a), pb = cam.project(b); if (pa.z < NEAR || pb.z < NEAR) return; ctx.lineWidth = w * (pa.s + pb.s) / 2; ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke(); };
  ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(247,249,252,.8)';
  seg(v3(-POST, BAR, 1), v3(-POST, 0, 2), 0.05); seg(v3(POST, BAR, 1), v3(POST, 0, 2), 0.05); seg(v3(-POST, 0, 2), v3(POST, 0, 2), 0.05);
  ctx.lineCap = 'butt';
}
// A cut-out standing at p (feet on the ground), h metres tall, tipped over by tilt degrees
function drawMan(ctx, cam, spr, p, h = 1.85, tilt = 0) {
  const q = cam.project(p); if (q.z < NEAR) return;
  const size = h * q.s;
  ctx.fillStyle = 'rgba(4,16,10,.3)'; ctx.beginPath(); ctx.ellipse(q.x, q.y, size * 0.3, size * 0.06, 0, 0, 7); ctx.fill();
  if (!spr.img.complete) return;
  ctx.save(); ctx.translate(q.x, q.y); if (tilt) ctx.rotate((tilt * Math.PI) / 180);
  ctx.drawImage(spr.img, -size / 2, -size * 0.97, size, size); ctx.restore();
}
