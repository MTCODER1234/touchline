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
  const r = stage.getBoundingClientRect(), k = r.width / 1440 || 1;
  const x0 = Math.max(-700, -r.left / k), y0 = Math.max(-500, -r.top / k), x1 = Math.min(2140, (innerWidth - r.left) / k), y1 = Math.min(1400, (innerHeight - r.top) / k);
  return { x0, y0, w: x1 - x0, h: y1 - y0, k };
}
function canvasFor(box, h = box.h) {
  const c = document.createElement('canvas'), px = Math.min(box.k * (devicePixelRatio || 1), 2600 / box.w);
  c.width = Math.ceil(box.w * px); c.height = Math.ceil(h * px);
  const ctx = c.getContext('2d');
  ctx.setTransform(px, 0, 0, px, -box.x0 * px, -box.y0 * px);
  return { c, ctx, px };
}

// The cut-outs: SVG drawings turned into pictures once, then reused
const SPRITES = new Map();
function sprite(key, svg) {
  if (SPRITES.has(key)) return SPRITES.get(key);
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.includes('xmlns') ? svg : svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"'));
  const ready = (img.decode ? img.decode() : new Promise((go) => { img.onload = go; })).catch(() => {});
  const out = { img, ready };
  SPRITES.set(key, out);
  return out;
}
const manSprite = (num, kit) => sprite(`man${num}${JSON.stringify(kit)}`, floatFig(200, num, kit));
const ballSprite = () => sprite('ball', ballSvg(120));
const glovesSprite = (kit) => sprite(`gloves${JSON.stringify(kit)}`, gloves(kit));

/* The stadium, drawn once per shot into pictures that are reused every frame:
   bg holds the sky, stands, still fans, ad boards and the pitch; crowd holds the fans who bounce, in two groups */
const BRANDS = [['Fizzaroo', '#FF8A1F', '#fff'], ['Glidewing', '#1E7FC8', '#fff'], ['Wombat Burgers', '#7A3A12', '#FFE3B0'], ['Dotwise', '#001530', '#fff'], ['Boltzee', '#F9E11E', '#0C1226'], ['Kickaroo', '#E1261C', '#fff'], ['Snaplet', '#5B2BB5', '#fff']];
function buildStadium(cam, box, { night, home, away }) {
  const bg = canvasFor(box), ctx = bg.ctx, rnd = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
  const sky = ctx.createLinearGradient(0, box.y0, 0, box.y0 + box.h * 0.6);
  sky.addColorStop(0, night ? '#02050F' : '#7FBCEB'); sky.addColorStop(1, night ? '#0B1838' : '#CFE8F8');
  ctx.fillStyle = sky; ctx.fillRect(box.x0, box.y0, box.w, box.h);
  if (night) { ctx.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { ctx.globalAlpha = 0.3 + rnd() * 0.6; ctx.fillRect(box.x0 + rnd() * box.w, box.y0 + rnd() * box.h * 0.25, 2, 2); } ctx.globalAlpha = 1; }

  // Stands: one behind the goal and one down each side, rising away from the pitch
  const seat = night ? '#1A2440' : '#33507E', seat2 = night ? '#141C33' : '#2A4370', roof = night ? '#0A0F1F' : '#1E2F4E';
  const behind = { a: (s) => v3(0, 0.9 + s * 21, 7 + s * 30), len: [-70, 70], dirx: 1 };
  const left = { a: (s) => v3(-37 - s * 30, 0.9 + s * 21, 0), len: [-112, 37], dirx: 0 }, right = { a: (s) => v3(37 + s * 30, 0.9 + s * 21, 0), len: [-112, 37], dirx: 0 };
  const opposite = { a: (s) => v3(0, 0.9 + s * 21, -112 - s * 30), len: [-70, 70], dirx: 1 }; // behind the far goal, seen from your own goal
  const at = (st, s, l) => { const p = st.a(s); return st.dirx ? v3(l, p.y, p.z) : v3(p.x, p.y, l); };
  for (const st of [behind, opposite, left, right]) {
    poly3(ctx, cam, [at(st, 0, st.len[0]), at(st, 0, st.len[1]), at(st, 1, st.len[1]), at(st, 1, st.len[0])], seat);
    for (let k = 1; k < 4; k++) { const a = k / 4 - 0.012, b = k / 4 + 0.012; poly3(ctx, cam, [at(st, a, st.len[0]), at(st, a, st.len[1]), at(st, b, st.len[1]), at(st, b, st.len[0])], seat2); }
    const top = st.a(1), t2 = add3(top, v3(0, 5, st.dirx ? Math.sign(top.z) * 3 : 0));
    poly3(ctx, cam, [at(st, 1, st.len[0]), at(st, 1, st.len[1]), st.dirx ? v3(st.len[1], t2.y, t2.z) : v3(t2.x, t2.y, st.len[1]), st.dirx ? v3(st.len[0], t2.y, t2.z) : v3(t2.x, t2.y, st.len[0])], roof);
  }
  // Floodlights on the roofs
  for (const p of [v3(-45, 30, 40), v3(45, 30, 40), v3(-70, 28, -30), v3(70, 28, -30)]) {
    const q = cam.project(p); if (q.z < NEAR) continue;
    const g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, 260);
    g.addColorStop(0, night ? 'rgba(255,255,240,.55)' : 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(q.x - 260, q.y - 260, 520, 520);
    ctx.fillStyle = '#fff'; for (let i = -1.5; i <= 1.5; i++) ctx.fillRect(q.x + i * q.s * 2.2 - q.s, q.y - q.s * 0.6, q.s * 1.8, q.s * 1.2);
  }

  // Fans: a body and a head each, in rows up the stands. Two in five sit still, the rest bounce
  const crowdTop = box.y0, layers = [0, 1].map(() => canvasFor(box));
  const shirts = [home.c1, home.c1, home.c1, home.c2, away.c1, away.c1, away.c1, away.c2, night ? '#2B3756' : '#3D5682', night ? '#1F2A45' : '#2C4266'];
  const skins = ['#F3CDAE', '#EBBB95', '#D9A077', '#A86B43', '#6E4329'];
  let n = 0, lowest = box.y0;
  for (const st of [behind, opposite, left, right]) {
    for (let row = 24; row >= 0; row--) {
      const s = (row + 0.5) / 25;
      for (let l = st.len[0]; l <= st.len[1]; l += 0.95) {
        const base = at(st, s, l + (row % 2) * 0.5), q = cam.project(add3(base, v3(0, 0.55, 0)));
        n++;
        if (q.z < NEAR || q.s < 1.2 || q.x < box.x0 - 20 || q.x > box.x0 + box.w + 20 || q.y < box.y0 - 20 || q.y > box.y0 + box.h + 20) continue;
        const g = (n * 7 + 3) % 5, c = g < 2 ? ctx : layers[g < 4 ? 0 : 1].ctx, w = q.s * 0.42, h = q.s * 0.34;
        c.globalAlpha = 1 - s * (night ? 0.45 : 0.3); // rows further back fade into the stand
        c.fillStyle = shirts[n % shirts.length]; c.fillRect(q.x - w / 2, q.y, w, h);
        c.fillStyle = skins[(n * 3) % skins.length]; c.beginPath(); c.arc(q.x, q.y - q.s * 0.07, q.s * 0.14, 0, 7); c.fill();
        if (n % 9 === 0) { c.strokeStyle = shirts[(n + 2) % shirts.length]; c.lineWidth = q.s * 0.09; c.beginPath(); c.moveTo(q.x - w * 0.4, q.y); c.lineTo(q.x - w * 0.7, q.y - q.s * 0.45); c.stroke(); }
        c.globalAlpha = 1; lowest = Math.max(lowest, q.y + h);
      }
    }
  }
  // Team banners hung on the stand behind the goal
  [[home, -16], [away, 6]].forEach(([kit, x0]) => {
    const p = (x, s) => { const q = behind.a(s); return v3(x, q.y + 0.3, q.z - 0.3); };
    poly3(ctx, cam, [p(x0, 0.2), p(x0 + 10, 0.2), p(x0 + 10, 0.33), p(x0, 0.33)], kit.c1);
    for (let i = 0; i < 5; i++) poly3(ctx, cam, [p(x0 + 1 + i * 2, 0.2), p(x0 + 2 + i * 2, 0.2), p(x0 + 2 + i * 2, 0.33), p(x0 + 1 + i * 2, 0.33)], kit.c2);
  });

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
  for (let z = -100, i = 3; z < 4; z += 6, i++) { board(v3(-36, 0, z + 6), v3(-36, 0, z), i); board(v3(36, 0, z), v3(36, 0, z + 6), i + 2); }

  // The lines
  const W = night ? '#E8EEF2' : '#FFFFFF', L = (a, b) => stripe3(ctx, cam, a, b, 0.12, W), G = (x, z) => v3(x, 0.01, z);
  L(G(-34, 0), G(34, 0)); L(G(-34, -105), G(-34, 0)); L(G(34, -105), G(34, 0)); L(G(-34, -52.5), G(34, -52.5));
  for (const [hw, dz] of [[9.16, 5.5], [20.16, 16.5]]) { L(G(-hw, 0), G(-hw, -dz)); L(G(hw, 0), G(hw, -dz)); L(G(-hw, -dz), G(hw, -dz)); }
  arc3(ctx, cam, v3(0, 0, -11), 9.15, Math.PI, Math.PI * 2, (p) => p.z < -16.5, W);
  arc3(ctx, cam, v3(0, 0, -52.5), 9.15, 0, Math.PI * 2, () => true, W);
  for (const z of [-11, -52.5]) { const q = cam.project(G(0, z)); if (q.z > NEAR) { ctx.fillStyle = W; ctx.beginPath(); ctx.ellipse(q.x, q.y, q.s * 0.16, q.s * 0.07, 0, 0, 7); ctx.fill(); } }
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
  ctx.strokeStyle = 'rgba(247,249,252,.8)';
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
