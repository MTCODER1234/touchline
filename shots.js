// The two first person views: taking a shot, and keeping one out
const VIEW = [0, 1.3, 1.08, 0.92, 0.78, 0.66, 0.56, 0.5];      // how big the goal looks from each distance
const KEEPER_EDGE = [0, 1.25, 1.41, 1.62, 1.83, 2.12, 2.45, 2.54]; // how much distance helps the keeper
const head = (title, text, done) => `<div class="abs head${done ? ' done' : ''}" aria-live="polite"><div><h1>${title}</h1><p>${text}</p></div></div>`;
const tag = (side, name, what, n, colour) => `<div class="abs tag" style="${side}:32px"><div><strong>${name}</strong>${what}</div><b style="color:${colour}">${n}</b></div>`;

// Better shooters hit it harder. Below 1 means the ball gets there sooner
const pace = (shoot) => clamp(1 - (shoot - 84) * 0.011, 0.82, 1.25);
// Works out where a drawn shot ends up. x from 375 to 1065 and y from 250 to 480 is the goal.
function resolveShot({ path, drawTime, lean, pan, d, shoot, keep, read = null, cosT = 1 }) {
  const S = VIEW[Math.min(d, 7)], start = path[0], end = path[path.length - 1];
  const flick = clamp(0.3 + drawTime * 0.65, 0.4, 0.95) * (0.86 + d * 0.05), time = flick * pace(shoot);
  const error = ((100 - shoot) * 1.1 + Math.max(0, 0.95 - flick) * 22) / S;
  const wobble = () => (Math.random() + Math.random() - 1) * error;
  const dx = wobble(), dy = wobble() * 0.8;
  const spot = { x: 720 + (end.x - pan - 720) / (S * cosT) + dx, y: Math.min(470, 480 + (end.y - 480) / S + dy) };
  const route = path.map((p, i) => { const t = i / (path.length - 1); return { x: p.x + dx * S * t, y: p.y + dy * S * t }; });
  const len = Math.hypot(end.x - start.x, end.y - start.y) || 1;
  const bend = Math.max(...path.map((p) => Math.abs((end.x - start.x) * (start.y - p.y) - (start.x - p.x) * (end.y - start.y)) / len));
  const from = 720 + lean, gap = Math.hypot(spot.x - from, (spot.y - 385) * 0.7) + Math.min(60, bend * 0.5);
  let reachPx = (80 + keep * 1.9 * time) * (0.6 + Math.random()) * KEEPER_EDGE[Math.min(d, 7)];
  if (read !== null) reachPx *= (spot.x < 605 ? -1 : spot.x > 835 ? 1 : 0) === read ? 1.4 : 0.75;
  const inside = spot.x >= 375 && spot.x <= 1065 && spot.y >= 250, post = spot.x > 363 && spot.x < 1077 && spot.y > 238;
  const result = !inside ? (post ? 'post' : 'wide') : gap < reachPx ? (gap > reachPx * 0.83 ? 'corner' : 'saved') : 'goal';
  return { result, spot, route, time, from, bend, reachPx, S };
}

// The net stretches around the ball, swings back and settles with the ball sitting inside it
// The keeper is just his gloves. When he is beaten they stop short of the ball
const gloves = (kit) => { const c = pale(kit.c1) ? '#E14A1F' : kit.c1; return `<svg width="142" height="142" viewBox="0 0 48 48" aria-hidden="true" style="overflow:visible"><g class="hover"><g transform="translate(11.5 24) rotate(-10) scale(.165) translate(-70 -84)">${glove(c)}</g><g transform="translate(36.5 24) rotate(10) scale(-.165 .165) translate(-70 -84)">${glove(c)}</g></g></svg>`; };
function beatenAt(spot, x, y) {
  const dx = x - spot.x || 1, dy = y - spot.y, len = Math.hypot(dx, dy), keep = Math.max(135, len * 0.4);
  return { x: clamp(spot.x + (dx / len) * keep, 440, 1000), y: clamp(spot.y + (dy / len) * keep, 320, 440) };
}
const dropTo = (t) => Math.min(1, t / 0.6) ** 2;
const NET = (id, style = '') => `<canvas class="abs" id="${id}" width="1420" height="500" style="left:365px;top:236px;width:710px;height:250px;pointer-events:none;${style}" aria-hidden="true"></canvas>`;
function drawNet(canvas, { x: cx, y: cy }, t) {
  const c = canvas.getContext('2d'), push = calm.matches ? 0.25 : Math.min(1, t / 0.09) * (0.28 + 0.72 * Math.exp(-t * 2.6) * Math.cos(t * 9)), by = cy + (452 - cy) * dropTo(t);
  const to = (x, y, first) => {
    const dx = x - cx, dy = y - by, f = push * Math.exp(-(dx * dx + dy * dy) / 9000), px = x + dx * f * 1.3, py = Math.max(254, y + dy * f * 1.3 - f * 16);
    if (first) c.moveTo(px, py); else c.lineTo(px, py);
  };
  c.setTransform(2, 0, 0, 2, -730, -472); c.clearRect(365, 236, 710, 250);
  c.strokeStyle = '#fff'; c.lineWidth = 2.6; c.beginPath();
  for (let x = 386; x <= 1056; x += 22) for (let y = 254; y <= 474; y += 20) to(x, y, y === 254);
  for (let y = 274; y <= 474; y += 20) for (let x = 386; x <= 1056; x += 22) to(x, y, x === 386);
  c.stroke();
  // The goal frame flashes gold
  c.globalAlpha = calm.matches ? 1 : 0.5 + 0.5 * Math.cos(t * 14) * Math.exp(-t * 0.8);
  c.strokeStyle = '#FFD23F'; c.lineWidth = 16; c.lineJoin = 'round'; c.beginPath(); c.moveTo(375, 483); c.lineTo(375, 250); c.lineTo(1065, 250); c.lineTo(1065, 483); c.stroke();
  c.globalAlpha = 1;
}
function takeShot({ shooter, keeper, rival, kit, rivalKit, d, shoot, keep, read = null, still = false, wall = false, title = 'One on one', spot = null, others = [], crowd = null }) {
  // Paper 3D: the camera stands behind the shooter on the line from the ball to the goal, wherever he is on the pitch
  const s = session, pen = still && !wall, S = VIEW[Math.min(d, 7)];
  const at = pen ? { x: 0, z: -11 } : spot || { x: 0, z: -(2.6 + d * 5.8) };
  const B0 = v3(at.x, 0.11, at.z), dir = norm3(v3(-at.x, 0, -at.z)), right = norm3(cross3(v3(0, 1, 0), dir)), far = Math.hypot(at.x, at.z);
  const cam = camera3(v3(B0.x - dir.x * 6.4, 2.8, B0.z - dir.z * 6.4), v3(0, 1.1, 0));
  const home = sub3(sub3(B0, mul3(dir, 0.8)), mul3(right, 0.75)); home.y = 0; // where the shooter stands, just behind the ball and to its left
  // The wall: four men 9 metres out, or nearer on a short free kick, covering one side of the goal
  const wallAt = wall ? Math.min(9.15, far * 0.45) : 0, wallLat = wall ? (Math.random() < 0.5 ? -1 : 1) * 0.8 : 0;
  const wallC = add3(add3(B0, mul3(dir, wallAt)), mul3(right, wallLat)); wallC.y = 0;
  const how = still ? (wall ? 'Flick the ball around the wall or over it' : 'Hold the ball and sway to shift the keeper, then flick') : 'Hold the ball, shuffle it one way, then flick it at goal';
  setScene('');
  stage.innerHTML = `<div class="fp v3" id="fp"><canvas class="abs" id="view3d" aria-hidden="true"></canvas>
    <svg class="abs" width="1440" height="900" style="left:0;top:0;pointer-events:none" aria-hidden="true"><path id="trace" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/></svg>
    <button class="abs" id="kickball" aria-label="Ball. Hold it and drag to shoot. With a keyboard, press A or D to sway, aim with the arrow keys and press Enter" style="left:666px;top:742px;width:108px;height:108px;border-radius:50%;touch-action:none;cursor:grab;opacity:0"></button>
    ${tag('left', esc(shooter.name), 'Shooting', shoot, 'var(--hot)')}${tag('right', esc(keeper.name), 'Keeping', keep, 'var(--cool)')}
    <div id="msg">${head(title, how)}</div></div>`;
  const $ = (id) => document.getElementById(id), fp = $('fp'), ball = $('kickball'), view = $('view3d');
  const box = visibleBox(), px = sharpness(box), ctx = view.getContext('2d');
  Object.assign(view.style, { left: box.x0 + 'px', top: box.y0 + 'px', width: box.w + 'px', height: box.h + 'px' });
  view.width = Math.ceil(box.w * px); view.height = Math.ceil(box.h * px);
  let scene = null; // built once the crests for the banners have loaded
  const me = manSprite(shooter.num, kit), foe = rival ? manSprite(rival.num, rivalKit) : null, bSpr = ballSprite(), gSpr = glovesSprite(rivalKit);
  const wallMen = wall ? [4, 6, 3, 5].map((n, i) => ({ spr: manSprite(n, rivalKit), p: add3(wallC, mul3(right, (i - 1.5) * 0.62)) })) : [];
  // Everyone else stands where they are on the board, but not in the way of a clear run on goal
  const rest = others.map((o) => ({ spr: manSprite(o.num, o.kit), p: v3(o.x, 0, o.z), bob: Math.random() * 6 })).filter(({ p }) => {
    if (pen && Math.abs(p.x) < 20.5 && p.z > -17.5) p.z = -18 - Math.random() * 4;
    const along = dot3(sub3(p, B0), dir), across = Math.abs(dot3(sub3(p, B0), right));
    return cam.toCam(p).z > 9.5 && !(along > -1 && along < far && across < 2.6);
  });
  const rivalFrom = rival?.at ? v3(rival.at.x, 0, rival.at.z) : add3(B0, add3(mul3(dir, 5), mul3(right, -6)));
  let phase = 'ready', gaze = 0, lean = 0, pan = 0, rush = 0, shuffle = 0, path = [], began = 0, fly = null, steps = 0, last = performance.now(), out = null, clock = 0, kickAt = 0;
  const ballAt = () => add3(B0, mul3(right, shuffle));
  const ballScreen = () => { const q = cam.project(ballAt()); return { x: q.x + pan, y: q.y }; };
  const goalMid = cam.project(v3(0, 1.1, 0)), goalFoot = cam.project(v3(0, 0, 0));
  let aim = { x: goalMid.x, y: goalMid.y };
  const point = (e) => { const b = fp.getBoundingClientRect(); return { x: ((e.clientX - b.left) / b.width) * 1440, y: ((e.clientY - b.top) / b.height) * 900 }; };
  const say = (t, text, done) => { $('msg').innerHTML = head(t, text, done); };
  function draw() {
    $('trace').setAttribute('d', path.map((p, i) => (i ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1)).join(''));
    if (path.length < 2) return;
    // The line warms up from white to red the harder you flick
    let len = 0; for (let i = 1; i < path.length; i++) len += Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
    const power = clamp(len / ((performance.now() - began) / 1000 + 0.02) / 2200, 0, 1);
    $('trace').setAttribute('stroke', power > 0.66 ? '#FF5A36' : power > 0.33 ? '#FFD23F' : '#FFFFFF');
    $('trace').setAttribute('stroke-width', 8 + power * 10);
  }
  fp.onpointerdown = (e) => {
    const p = point(e), b = ballScreen();
    if (phase !== 'ready' || Math.hypot(p.x - b.x, p.y - b.y) > 110) return;
    e.preventDefault(); try { fp.setPointerCapture(e.pointerId); } catch {}
    phase = 'hold'; fp.style.cursor = 'grabbing'; grabX = p.x - shuffle * 120;
  };
  let grabX = 0;
  fp.onpointermove = (e) => {
    const p = point(e), b = ballScreen();
    if (phase === 'hold') {
      gaze = clamp((p.x - b.x) / 210, -1, 1);
      if (!still) shuffle = clamp((p.x - grabX) / 120, -1.6, 1.6);
      if (p.y < b.y - 80) { phase = 'draw'; began = performance.now(); path = [{ x: b.x, y: b.y }, p]; draw(); }
    } else if (phase === 'draw') {
      const q = path[path.length - 1];
      if (Math.hypot(p.x - q.x, p.y - q.y) > 5) path.push(p);
      draw();
    }
  };
  const stop = () => { if (phase === 'draw' || phase === 'hold') { phase = 'ready'; path = []; draw(); fp.style.cursor = ''; } };
  fp.onpointercancel = stop;
  fp.onpointerup = () => {
    if (phase === 'hold') return stop();
    if (phase !== 'draw') return;
    if (path[path.length - 1].y > goalFoot.y + 40) { stop(); say(title, 'Flick it all the way to the goal'); } else shootNow((performance.now() - began) / 1000);
  };
  ball.onkeydown = (e) => {
    if (phase !== 'ready') return;
    const step = { ArrowLeft: [-30, 0], ArrowRight: [30, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key], sway = { a: -1, d: 1 }[e.key.toLowerCase()];
    if (sway) gaze = sway;
    if (step) { e.preventDefault(); began = performance.now(); aim = { x: clamp(aim.x + step[0], goalMid.x - 420, goalMid.x + 420), y: clamp(aim.y + step[1], goalMid.y - 160, goalFoot.y) }; path = bendAround(); draw(); }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); path = bendAround(); shootNow(0.3); }
  };
  // Keyboard shots curve past the wall by themselves
  function bendAround() {
    const b = ballScreen(), wx = wall ? cam.project(wallC).x : 0, push = wall ? (aim.x < wx ? -1 : 1) * 330 : 0;
    return [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => ({ x: b.x + (aim.x - b.x) * t + push * 4 * t * (1 - t) * 0.6, y: b.y + (aim.y - b.y) * t }));
  }
  // The flick decides where on the goal it goes, how hard, and how much it bends
  function shootNow(drawTime) {
    if (path.length < 2) return stop();
    const line = smoothPath(path), start = line[0], end = line[line.length - 1], g = cam.onGoal(end.x - pan, end.y);
    const flick = clamp(0.3 + drawTime * 0.65, 0.4, 0.95) * (0.86 + d * 0.05), time = flick * pace(shoot);
    const error = ((100 - shoot) * 1.1 + Math.max(0, 0.95 - flick) * 22) / S, wobble = () => (Math.random() + Math.random() - 1) * error;
    const gx = g.ok ? g.x : Math.sign(end.x - start.x) * 9, gy = g.ok ? g.y : 4;
    const spotPx = { x: 720 + gx * PPM + wobble(), y: Math.min(470, 480 - gy * PPM + wobble() * 0.8) };
    const len = Math.hypot(end.x - start.x, end.y - start.y) || 1;
    let bend = 0, sign = 0;
    for (const p of line) { const c = ((end.x - start.x) * (start.y - p.y) - (start.x - p.x) * (end.y - start.y)) / len; if (Math.abs(c) > bend) { bend = Math.abs(c); sign = Math.sign(c); } }
    const from = 720 + lean, gap = Math.hypot(spotPx.x - from, (spotPx.y - 385) * 0.7) + Math.min(60, bend * 0.5);
    let reachPx = (80 + keep * 1.9 * time) * (0.6 + Math.random()) * KEEPER_EDGE[Math.min(d, 7)];
    if (read !== null) reachPx *= (spotPx.x < 605 ? -1 : spotPx.x > 835 ? 1 : 0) === read ? 1.4 : 0.75;
    const inside = spotPx.x >= 375 && spotPx.x <= 1065 && spotPx.y >= 250, post = spotPx.x > 363 && spotPx.x < 1077 && spotPx.y > 238;
    let result = !inside ? (post ? 'post' : 'wide') : gap < reachPx ? (gap > reachPx * 0.83 ? 'corner' : 'saved') : 'goal';
    const E = v3((spotPx.x - 720) / PPM, (480 - spotPx.y) / PPM, 0), B = ballAt();
    fly = { t: 0, time, result, spot: spotPx, from, bend, B, E, curve: -sign * clamp(bend / 260, 0, 1) * (1 + far / 16), arc: 0.25 + 0.5 * clamp(E.y / BAR, 0, 1.2) + far / 45, cut: 1 };
    // Into the wall: follow the flight and stop where it meets the men
    if (wall) for (let k = 0.02; k <= 1; k += 0.02) {
      const P = flight(k), along = dot3(sub3(P, B), dir), across = dot3(sub3(P, wallC), right);
      if (along >= wallAt - 0.3 && along <= wallAt + 0.3 && Math.abs(across) < 1.3 && P.y < 1.95) { fly.result = result = 'wall'; fly.cut = k; fly.time *= Math.max(0.3, k); break; }
    }
    fly.kmh = Math.round(clamp(132 - drawTime * 75, 60, 122) / pace(shoot));
    const side = Math.sign(spotPx.x - from) || 1, endPx = result === 'saved' ? spotPx : result === 'corner' ? { x: spotPx.x - side * 45, y: spotPx.y + 10 } : beatenAt(spotPx, from, 415);
    fly.dive = v3((endPx.x - 720) / PPM, (480 - endPx.y) / PPM, -0.3); fly.tilt = side * Math.min(40, Math.abs(spotPx.x - from) * 0.2); fly.side = side;
    path = []; draw();
    // Set pieces start with a run up
    if (still && !calm.matches) { phase = 'run'; steps = 0; } else kick();
  }
  // Where the ball is part way through its flight: it bends sideways and rises, then comes down on the spot it was hit at
  function flight(k) {
    const P = lerp3(fly.B, fly.E, k), w = Math.sin(Math.PI * k);
    return add3(P, v3(right.x * fly.curve * w, fly.arc * w, right.z * fly.curve * w));
  }
  function kick() { phase = 'fly'; kickAt = clock; }
  function finish(result) {
    phase = 'done';
    const wrong = fly && lean * (fly.spot.x - 720) < 0 && Math.abs(lean) > 35, kmh = fly ? `, ${fly.kmh} km/h` : '';
    const text = { goal: ['GOAL!', (fly?.bend > 70 ? 'What a curler' : wrong ? 'You sent him the wrong way' : fly?.kmh > 112 ? 'An absolute rocket' : 'Tucked away') + kmh], saved: ['Saved!', (fly?.time > 0.85 ? 'He had time to get there' : 'He read it') + kmh], corner: ['Tipped behind!', 'Corner'], wide: ['Missed!', 'Off target' + kmh], post: ['Off the post!', 'So close' + kmh], wall: ['Into the wall!', 'Bend it more next time'], block: ['Blocked!', rival ? `${esc(rival.name)} got there first` : ''] }[result];
    say(text[0], text[1], true);
    if (result === 'goal') { fp.classList.add('cheer'); cheer(); confetti(fp, [kit.c1, kit.c2, '#FFD23F']); }
    if (['post', 'wall', 'corner', 'saved'].includes(result) && !calm.matches) fp.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(9px,-5px)' }, { transform: 'translate(-7px,4px)' }, { transform: 'translate(0,0)' }], { duration: 260 });
    setTimeout(() => { if (s === session) out(result); }, result === 'goal' ? 2900 : 1900);
  }
  function tick(now) {
    if (s !== session || !fp.isConnected) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now; clock += dt;
    let zoom = 1, P = ballAt(), hit = null, netT = 0, glove = v3(lean / PPM, 1.05, -0.3), tilt = 0, manAt = home, manTilt = 0;
    if (phase === 'ready' || phase === 'hold' || phase === 'draw') {
      // Everything slows down while you flick, so a good shot feels like yours
      const slow = phase === 'draw' ? 0.4 : 1, want = gaze * 140, fooled = Math.abs(lean) > 20 && want * lean < lean * lean;
      lean += (want - lean) * (1 - Math.exp(-dt * slow * keep * (fooled ? 0.004 : 0.03)));
      if (phase !== 'draw' && !calm.matches) pan += (-gaze * 24 - pan) * (1 - Math.exp(-dt * 6));
      if (rival) rush = Math.min(1, rush + (dt * slow) / rushTime);
      if (phase === 'ready' && !still) shuffle += -shuffle * (1 - Math.exp(-dt * 8));
      glove = v3(lean / PPM, 1.05, -0.3); manAt = add3(home, mul3(right, shuffle));
      if (still) manAt = sub3(sub3(home, mul3(dir, 0.8)), mul3(right, 0.35));
      if (rush >= 1) { path = []; draw(); finish('block'); }
    }
    if (phase === 'run') {
      steps = Math.min(1, steps + dt / 0.6);
      manAt = sub3(sub3(home, mul3(dir, 0.8 * (1 - steps))), mul3(right, 0.35 * (1 - steps))); manAt.y = Math.abs(Math.sin(steps * 14)) * 0.08;
      if (steps === 1) kick();
    } else if (fly) {
      if (phase === 'fly' || phase === 'done') { const k2 = clamp((clock - kickAt) / 0.22, 0, 1); manTilt = Math.sin(Math.PI * k2) * 9; manAt = add3(home, mul3(dir, 0.3 * k2)); }
      fly.t = calm.matches ? fly.time + 0.4 : fly.t + dt;
      const k = Math.min(1, fly.t / fly.time), ease = 1 - Math.pow(1 - k, 1.6), end = fly.result === 'wall' ? 0.35 : 1, over = Math.max(0, fly.t - fly.time);
      P = flight(Math.min(ease, 1) * fly.cut);
      zoom = calm.matches ? 1 : 1 + 0.14 * ease * end;
      if (k === 1) {
        const E = flight(fly.cut), g = 9.8;
        if (fly.result === 'goal') { netT = over; hit = fly.E; P = v3(E.x, E.y + (0.11 - E.y) * dropTo(over), Math.min(1.5, over * 7)); zoom += calm.matches ? 0 : 0.3 * Math.min(1, over / 0.5); }
        else if (fly.result === 'saved') P = add3(fly.dive, v3(0, 0, 0.05));
        else if (fly.result === 'corner') P = add3(E, v3(fly.side * 3 * over, Math.max(0.11 - E.y, 2.5 * over - 4 * over * over), 3 * over));
        else if (fly.result === 'post') P = add3(E, v3(fly.side * 2.5 * over, Math.max(0.11 - E.y, 1.5 * over - g / 2 * over * over), -6 * over));
        else if (fly.result === 'wide') P = add3(E, v3(Math.sign(E.x || 1) * 2 * over, -Math.min(E.y - 0.11, g / 2 * over * over), 9 * over));
        else if (fly.result === 'wall') P = add3(E, v3(fly.side * 1.5 * over, Math.max(0.11 - E.y, 1.5 * over - g / 2 * over * over), -5 * over));
        if (phase === 'fly') finish(fly.result);
      }
      // The keeper's gloves fly to where he thinks the ball is going
      const gl = clamp((fly.t - 0.1) / (fly.time - 0.1), 0, 1), glide = 1 - (1 - gl) * (1 - gl);
      if (fly.result !== 'wall') { glove = add3(lerp3(v3(lean / PPM, 1.05, -0.3), fly.dive, glide), v3(0, -Math.sin(Math.PI * gl) * 0.25, 0)); tilt = fly.tilt * glide; }
    }
    // Draw: the stadium pictures, then the net, then everything else from the back to the front
    ctx.setTransform(px, 0, 0, px, -box.x0 * px, -box.y0 * px);
    ctx.save();
    ctx.translate(goalMid.x + pan, goalMid.y); ctx.scale(zoom, zoom); ctx.translate(-goalMid.x, -goalMid.y);
    ctx.drawImage(scene.bg, box.x0, box.y0, box.w, box.h);
    if (!calm.matches) { const hop = (k) => Math.max(0, Math.sin(clock * (11 + k * 2) + k * 2)) * 3; ctx.drawImage(scene.crowd[0], 0, 0, scene.crowd[0].width, scene.crowd[0].height * (scene.crowdH / box.h), box.x0, box.y0 - hop(0), box.w, scene.crowdH); ctx.drawImage(scene.crowd[1], 0, 0, scene.crowd[1].width, scene.crowd[1].height * (scene.crowdH / box.h), box.x0, box.y0 - hop(1), box.w, scene.crowdH); }
    else { ctx.drawImage(scene.crowd[0], box.x0, box.y0, box.w, box.h); ctx.drawImage(scene.crowd[1], box.x0, box.y0, box.w, box.h); }
    drawNet3(ctx, cam, hit, netT);
    const items = [{ p: v3(0, 1.2, 0), draw: () => drawPosts3(ctx, cam) }, { p: glove, draw: () => { const q = cam.project(glove); if (q.z < NEAR || !gSpr.img.complete) return; const w = q.s * 0.95; ctx.save(); ctx.translate(q.x, q.y); ctx.rotate((tilt * Math.PI) / 180); ctx.drawImage(gSpr.img, -w / 2, -w / 2, w, w); ctx.restore(); } }];
    items.push({ p: P, draw: () => {
      const q = cam.project(P), f = cam.project(v3(P.x, 0, P.z)); if (q.z < NEAR) return;
      const r = q.s * 0.2;
      ctx.fillStyle = 'rgba(4,16,10,.3)'; ctx.beginPath(); ctx.ellipse(f.x, f.y, r * 1.1, r * 0.35, 0, 0, 7); ctx.fill();
      if (!bSpr.img.complete) return;
      ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(fly ? clock * 12 : shuffle); ctx.drawImage(bSpr.img, -r, -r, 2 * r, 2 * r); ctx.restore();
    } });
    items.push({ p: manAt, draw: () => drawMan(ctx, cam, me, manAt, 1.85, manTilt) });
    for (const m of wallMen) items.push({ p: m.p, draw: () => drawMan(ctx, cam, m.spr, v3(m.p.x, fly && fly.t > fly.time * 0.3 && !calm.matches ? Math.max(0, Math.sin(Math.min(1, (fly.t - fly.time * 0.3) / 0.5) * Math.PI)) * 0.45 : 0, m.p.z)) });
    for (const o of rest) items.push({ p: o.p, draw: () => drawMan(ctx, cam, o.spr, v3(o.p.x, calm.matches ? 0 : Math.max(0, Math.sin(clock * 5 + o.bob)) * 0.05, o.p.z)) });
    if (foe) { const R = lerp3(rivalFrom, add3(B0, mul3(right, 0.6)), rush); items.push({ p: R, draw: () => drawMan(ctx, cam, foe, v3(R.x, calm.matches ? 0 : Math.abs(Math.sin(clock * 12)) * 0.07, R.z)) }); }
    items.map((it) => ({ ...it, z: cam.toCam(it.p).z })).sort((a, b) => b.z - a.z).forEach((it) => it.draw());
    ctx.restore();
    // Keep the invisible ball button over the ball, for keyboards and screen readers
    const b = ballScreen(); ball.style.transform = `translate(${b.x - 720}px,${b.y - 796}px)`;
    requestAnimationFrame(tick);
  }
  const rushTime = rival ? 5.5 + rival.away * 1.1 : 0;
  Promise.all([me, foe, bSpr, gSpr, ...wallMen.map((m) => m.spr), ...rest.map((o) => o.spr), ...stadiumCrests()].filter(Boolean).map((x) => x.ready)).then(() => { if (s !== session) return; scene = buildStadium(cam, box, stadiumLook(kit, rivalKit)); requestAnimationFrame(tick); });
  ball.focus({ preventScroll: true });
  return new Promise((go) => { out = (r) => go(r === 'wall' ? 'block' : r); });
}
// Evens out a hand drawn stroke so the ball glides along it
function smoothPath(path) {
  let pts = path;
  for (let n = 0; n < 2; n++) pts = pts.map((p, i) => (i && i < pts.length - 1 ? { x: (pts[i - 1].x + p.x * 2 + pts[i + 1].x) / 4, y: (pts[i - 1].y + p.y * 2 + pts[i + 1].y) / 4 } : p));
  const len = [0]; for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  const total = len[len.length - 1] || 1, out = [];
  for (let k = 0, i = 1; k <= 24; k++) {
    const want = (total * k) / 24;
    while (i < len.length - 1 && len[i] < want) i++;
    const m = clamp((want - len[i - 1]) / (len[i] - len[i - 1] || 1), 0, 1);
    out.push({ x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * m, y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * m });
  }
  return out;
}
function confetti(box, colours) {
  if (calm.matches) return;
  for (let i = 0; i < 45; i++) {
    const c = document.createElement('i');
    c.style.cssText = `position:absolute;left:${Math.random() * 1440}px;top:-20px;width:12px;height:20px;background:${colours[i % colours.length]};pointer-events:none`;
    box.append(c);
    c.animate([{ transform: 'translate(0,0) rotate(0)' }, { transform: `translate(${Math.random() * 300 - 150}px,980px) rotate(${Math.random() * 1400 - 700}deg)` }], { duration: 1500 + Math.random() * 1600, delay: Math.random() * 500, easing: 'ease-in', fill: 'both' });
  }
}

/* ---------- in goal ---------- */
const FLIGHT = [0, 0.61, 0.7, 0.8, 0.91, 1.02, 1.14, 1.24]; // seconds for the ball to arrive from each distance
// One glove, drawn as thick rounded fingers on a palm. The left hand is the same thing flipped
function glove(colour) {
  const fingers = 'M34 74L24 34M54 68L50 20M76 68L78 18M97 74L106 32M108 104L134 78';
  return `<path d="${fingers}" stroke="#10223F" stroke-width="27" stroke-linecap="round"/><rect x="18" y="58" width="96" height="84" rx="30" fill="#10223F"/><path d="${fingers}" stroke="#fff" stroke-width="19" stroke-linecap="round"/><rect x="22" y="62" width="88" height="76" rx="26" fill="#fff"/><path d="M34 70L27 42M54 64L51 32M76 64L77 30M97 70L103 42" stroke="${colour}" stroke-width="7" stroke-linecap="round"/><rect x="36" y="86" width="60" height="30" rx="13" fill="${colour}"/><rect x="26" y="130" width="80" height="26" rx="9" fill="${colour}" stroke="#10223F" stroke-width="5"/>`;
}
// Taller posts, so the camera can tilt without showing where they end
ART.frame = ART.frame.replaceAll('M106 900V110H1334V900', 'M106 1020V110H1334V1020').replace('style="', 'style="overflow:visible;');
const groundAt = (z) => 330 + 620 / z;
// The goal around you, seen from the line: posts out at the sides, the crossbar above, and the net beyond them
function goalFrame(ctx, half, box) {
  const L = 720 - half, Rt = 720 + half, top = 96, w = 44, far = 1500;
  ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 2; ctx.beginPath();
  for (let x = L - w / 2; x > L - far; x -= 38) { ctx.moveTo(x, top); ctx.lineTo(x - (L - x) * 0.08, 1000); }
  for (let x = Rt + w / 2; x < Rt + far; x += 38) { ctx.moveTo(x, top); ctx.lineTo(x + (x - Rt) * 0.08, 1000); }
  for (let y = top - 30; y > box.y0 - 60; y -= 34) { ctx.moveTo(L - far, y); ctx.lineTo(Rt + far, y); }
  for (let y = top + 40; y < 1000; y += 46) { ctx.moveTo(L - far, y); ctx.lineTo(L - w / 2, y); ctx.moveTo(Rt + w / 2, y); ctx.lineTo(Rt + far, y); }
  for (let x = L; x < Rt; x += 60) { ctx.moveTo(x, top - w / 2); ctx.lineTo(x + (x - 720) * 0.12, box.y0 - 60); }
  ctx.stroke();
  ctx.fillStyle = '#F4F7FB'; ctx.strokeStyle = '#B9C6D6'; ctx.lineWidth = 4;
  ctx.fillRect(L - w / 2, top - w / 2, Rt - L + w, w); ctx.strokeRect(L - w / 2, top - w / 2, Rt - L + w, w);
  for (const x of [L, Rt]) { ctx.fillRect(x - w / 2, top - w / 2, w, 1100); ctx.strokeRect(x - w / 2, top - w / 2, w, 1100); }
}
// Canvas pictures are drawn at the screen's sharpness, but never more than 1.5 times, so big screens stay smooth
const sharpness = (box) => Math.min(box.k * Math.min(devicePixelRatio || 1, 1.5), 2600 / box.w);
function saveShot({ shooter, keeper, kit, rivalKit, d, shoot, keep, level, wall = false, still = wall, title = 'You’re in goal', spot = null, others = [], crowd = null }) {
  // Your own eyes, stood in goal: the stadium is paper 3D, and your arms and gloves are drawn over it like before
  const s = session, pen = still && !wall, k = Math.min(d, 7), o = edge(kit);
  const at = pen ? { x: 0, z: -11 } : spot || { x: 0, z: -(2.6 + d * 5.8) };
  const B0 = v3(at.x, 0.11, at.z), dir = norm3(v3(-at.x, 0, -at.z)), right = norm3(cross3(v3(0, 1, 0), dir)), far = Math.hypot(at.x, at.z);
  const cam = camera3(v3(0, 1.45, 1.6), v3(at.x * 0.12, 0.9, -14), 1050, 720, 410);
  const man0 = sub3(sub3(B0, mul3(dir, 0.6)), mul3(right, 0.45)); man0.y = 0;
  const wallAt = wall ? Math.min(9.15, far * 0.45) : 0, wallC = add3(B0, mul3(dir, wallAt)); wallC.y = 0;
  setScene('');
  stage.innerHTML = `<div class="fp v3" id="fp" tabindex="0" aria-label="You are in goal. Move your gloves with the mouse, a finger or the arrow keys" style="cursor:none"><div class="abs" id="cam" style="inset:0;transform-origin:720px 900px;will-change:transform"><canvas class="abs" id="view3d" aria-hidden="true"></canvas></div>
    <div class="abs" id="hands" style="left:560px;top:430px;width:320px;height:180px;pointer-events:none"><svg id="gloves" width="320" height="180" viewBox="0 0 320 180" style="overflow:visible" aria-hidden="true"><g transform="translate(156 8) scale(-1 1) rotate(8 66 100)">${glove(kit.c1)}</g><g transform="translate(164 8) rotate(8 66 100)">${glove(kit.c1)}</g></svg></div>
    ${tag('left', esc(shooter.name), 'Shooting', shoot, 'var(--hot)')}${tag('right', esc(keeper.name), 'Keeping', keep, 'var(--cool)')}
    <div id="msg">${head(title, still ? 'Wait for his run up, then follow the ball. He may fake one way' : 'Follow the ball with your gloves. He may fake one way first')}</div></div>`;
  const $ = (id) => document.getElementById(id), fp = $('fp'), view = $('view3d');
  const box = visibleBox(), px = sharpness(box), ctx = view.getContext('2d');
  // The goal is wider than the screen: your gloves only reach the posts at the edges, and the camera follows them across
  const Z = 1.5, SEE = 0.55, wideBox = { ...box, x0: box.x0 - 470, w: box.w + 940 }, POSTX = 614 * Z, toWorld = (sx) => 720 + (sx - 720) / SEE;
  Object.assign(view.style, { left: box.x0 + 'px', top: box.y0 + 'px', width: box.w + 'px', height: box.h + 'px' });
  view.width = Math.ceil(box.w * px); view.height = Math.ceil(box.h * px);
  let scene = null; // built once the crests for the banners have loaded
  const him = manSprite(shooter.num, rivalKit), bSpr = ballSprite();
  const wallMen = wall ? [4, 6, 3].map((n, i) => ({ spr: manSprite(n, kit), p: add3(wallC, mul3(right, (i - 1) * 0.62)) })) : [];
  const rest = others.map((q) => ({ spr: manSprite(q.num, q.kit), p: v3(q.x, 0, q.z), bob: Math.random() * 6 })).filter(({ p }) => {
    if (pen && Math.abs(p.x) < 20.5 && p.z > -17.5) p.z = -18 - Math.random() * 4;
    return Math.hypot(p.x - B0.x, p.z - B0.z) > 2.5 && Math.hypot(p.x - wallC.x, p.z - wallC.z) > 2;
  });
  // The shot is worked out on the screen, the same as before; the ball then flies in 3D to that spot
  const fake = Math.random() < ({ Easy: 0.3, Medium: 0.5, Hard: 0.7 }[level] || 0.5), run = (still ? 2.3 : 1.7) + Math.random() * 0.8, jog = still ? 1.1 : run;
  const T = FLIGHT[k] * pace(shoot - 3) + ({ Easy: 0.12, Hard: -0.06 }[level] || 0);
  const side = Math.random() < 0.5 ? -1 : 1, spread = ((100 - shoot) * 2 + d * 12) * (Math.random() + Math.random() - 1);
  const wide = Math.random() < 0.04 + d * 0.025 + (90 - shoot) * 0.004;
  const flat = wide ? { x: side < 0 ? 30 : 1410, y: 220 + Math.random() * 300 } : { x: clamp(720 + side * (90 + Math.pow(Math.random(), 0.7) * 400) + spread, 200, 1240), y: 220 + Math.random() * 480 };
  const target = { x: 720 + (flat.x - 720) * Z, y: flat.y };
  const tell = fake ? -side : side, curl = shoot >= 84 && Math.random() < 0.7 ? clamp((shoot - 82) / 14, 0, 1) : 0, bend = curl ? (Math.random() < 0.65 ? -side : side) * (60 + curl * 120) * (0.75 + Math.random() * 0.25) : (Math.random() - 0.5) * 30, top = (900 + keep * 6) * Z, R = 98 + keep * 0.28;
  const hit = cam.onGoal(target.x, target.y), E = v3(hit.x, hit.y, 0), arc = 0.25 + far / 60;
  let t = 0, want = { x: 720, y: 640 }, pos = { x: 720, y: 640 }, over = 0, result = null, off = null, last = performance.now(), out = null, lastBall = { x: 720, y: 500, r: 10 };
  const beaten = wide ? null : concede(fp, kit);
  fp.onpointermove = fp.onpointerdown = (e) => { const b = fp.getBoundingClientRect(); want = { x: clamp(toWorld(((e.clientX - b.left) / b.width) * 1440), 720 - POSTX - 80, 720 + POSTX + 80), y: clamp(((e.clientY - b.top) / b.height) * 900, 170, 780) }; };
  fp.onkeydown = (e) => { const v = { ArrowLeft: [-170, 0], ArrowRight: [170, 0], ArrowUp: [0, -130], ArrowDown: [0, 130] }[e.key]; if (v) { e.preventDefault(); want = { x: clamp(want.x + v[0] * Z, 720 - POSTX - 80, 720 + POSTX + 80), y: clamp(want.y + v[1], 170, 780) }; } };
  // The ball part way through its flight: it rises, bends, and lands on the target spot of the screen
  const flight = (f) => { const P = lerp3(B0, E, f), w = Math.sin(Math.PI * f); return add3(P, v3(0, arc * w, 0)); };
  function tick(now) {
    if (s !== session || !fp.isConnected) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    // Gloves ease towards the pointer, up to a top speed, so they feel quick but not glued to it
    if (!result) {
      const gx = want.x - pos.x, gy = want.y - pos.y, gap = Math.hypot(gx, gy), go = Math.min(gap * (1 - Math.exp(-dt * 20)), top * dt);
      if (gap > 0.5) { pos.x += (gx / gap) * go; pos.y += (gy / gap) * go; }
    }
    const pan = -(pos.x - 720) * (1 - SEE), gx = pos.x + pan, lean = (gx - 720) / 570; // gx: where the gloves are on the screen
    $('hands').style.transform = `translate(${gx - 720}px,${pos.y - 520}px) rotate(${lean * 16}deg)`;
    // The camera sways with your gloves, as a keeper's head would
    // Run up, then the strike. A fake leans away from where the ball will go
    const f = clamp((t - run) / T, 0, 1), near = clamp((t - run + jog) / jog, 0, 1), running = near > 0 && t < run, late = clamp((t - run + 0.5) / 0.32, 0, 1);
    const manAt = add3(sub3(man0, mul3(dir, (1 - near) * 1.6)), mul3(right, -tell * late * 0.25)); manAt.y = running ? Math.abs(Math.sin(t * 15)) * 0.06 : 0;
    // Draw the world
    ctx.setTransform(px, 0, 0, px, -box.x0 * px, -box.y0 * px); ctx.save();
    // The camera follows your gloves across the goal and a little up and down
    // Straight moves only: sliding pictures across is far cheaper than turning them
    const camT = () => ctx.translate(Math.round(pan), calm.matches ? 0 : Math.round((520 - pos.y) * 0.05));
    camT();
    ctx.drawImage(scene.bg, wideBox.x0, wideBox.y0, wideBox.w, wideBox.h);
    const hop = (n) => (calm.matches ? 0 : Math.max(0, Math.sin(t * (11 + n * 2) + n * 2)) * 3);
    scene.crowd.forEach((c, n) => ctx.drawImage(c, 0, 0, c.width, c.height * (scene.crowdH / wideBox.h), wideBox.x0, wideBox.y0 - hop(n), wideBox.w, scene.crowdH));
    const items = [{ p: manAt, draw: () => drawMan(ctx, cam, him, manAt, 1.85, (t >= run && t < run + 0.25 ? 8 : 0) + tell * late * 9) }];
    for (const m of wallMen) items.push({ p: m.p, draw: () => drawMan(ctx, cam, m.spr, v3(m.p.x, t > run && t < run + 0.6 && !calm.matches ? Math.sin(((t - run) / 0.6) * Math.PI) * 0.45 : 0, m.p.z)) });
    for (const q of rest) items.push({ p: q.p, draw: () => drawMan(ctx, cam, q.spr, v3(q.p.x, calm.matches ? 0 : Math.max(0, Math.sin(t * 5 + q.bob)) * 0.05, q.p.z)) });
    items.map((it) => ({ ...it, z: cam.toCam(it.p).z })).sort((a, b) => b.z - a.z).forEach((it) => it.draw());
    // The ball: in 3D while it flies, then on the screen once it reaches you
    let ball;
    if (!result) {
      const P = t < run ? B0 : flight(f), q = cam.project(P), sh = cam.project(v3(P.x, 0, P.z)), r = q.s * 0.11, w = Math.sin(Math.PI * f);
      ball = { x: q.x + bend * w, y: q.y, r, spin: t < run ? 0 : t * 9 };
      ctx.fillStyle = 'rgba(4,16,10,.3)'; ctx.beginPath(); ctx.ellipse(sh.x + bend * w, sh.y, r * 1.1, r * 0.35, 0, 0, 7); ctx.fill();
      lastBall = ball;
    } else {
      over += dt;
      if (result === 'saved' && off) ball = { x: off.x + off.vx * over, y: off.y + off.vy * over + 900 * over * over, r: lastBall.r * (1 - Math.min(0.5, over * 0.6)), spin: t * 9 };
      else if (result === 'saved') ball = { x: pos.x, y: pos.y + 16, r: lastBall.r, spin: 0 };
      else ball = { x: lastBall.x, y: lastBall.y + 260 * over * over, r: lastBall.r * (1 + over * 0.5), spin: t * 9, fade: clamp(1.4 - over * 1.6, 0, 1) };
    }
    goalFrame(ctx, POSTX, box);
    ctx.restore();
    // Your arms reach up from the bottom of the screen to the gloves
    ctx.save(); ctx.lineCap = 'round';
    for (const dr of [-1, 1]) {
      const a = (lean * 16 * Math.PI) / 180, hx = gx + dr * 82 * Math.cos(a) - 74 * Math.sin(a), hy = pos.y + 74 * Math.cos(a) + dr * 82 * Math.sin(a), sx = 720 + dr * 210 + lean * 260;
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo((hx + sx) / 2 + dr * 60, (hy + 960) / 2 + 30, sx, 980);
      ctx.strokeStyle = o; ctx.lineWidth = 84; ctx.stroke(); ctx.strokeStyle = kit.c1; ctx.lineWidth = 74; ctx.stroke();
    }
    ctx.restore();
    if (bSpr.img.complete) { ctx.save(); camT(); ctx.globalAlpha = ball.fade ?? 1; ctx.translate(ball.x, ball.y); ctx.rotate(ball.spin); ctx.drawImage(bSpr.img, -ball.r, -ball.r, 2 * ball.r, 2 * ball.r); ctx.restore(); }
    if (f >= 1 && !result) {
      const gap = Math.hypot(pos.x - target.x, pos.y - target.y);
      result = wide ? 'wide' : gap < R ? 'saved' : 'goal';
      if (result === 'saved' && gap > R * 0.8) { const dx = target.x - pos.x || side; off = { x: target.x, y: target.y, vx: Math.sign(dx) * 700, vy: -420 }; }
      if (result === 'saved') { $('gloves').classList.add('pop'); fp.classList.add('cheer'); }
      const kmh = `, ${Math.round(104 / pace(shoot - 3))} km/h`;
      $('msg').innerHTML = { saved: head(off ? 'Tipped away!' : 'What a save!', (fake ? 'You didn’t fall for the fake' : off ? 'Just got a hand to it' : 'Safe hands') + kmh, true), goal: head('Goal', (fake ? `${esc(shooter.name)} sold you the fake` : gap < R * 1.6 ? 'So close' : 'Right in the corner') + kmh, true), wide: head('Wide!', 'Let off', true) }[result];
      if (result === 'goal' && !calm.matches) { const red = document.createElement('div'); red.className = 'abs'; red.style.cssText = 'inset:0;background:#E5391B;pointer-events:none'; fp.append(red); red.animate([{ opacity: 0.55 }, { opacity: 0 }], { duration: 700, fill: 'forwards' }); }
      if (result === 'goal') setTimeout(() => { if (s === session) beaten(flat); }, 380);
      if (result !== 'wide') cheer(result === 'saved' ? 0.4 : 0.55);
      setTimeout(() => { if (s === session) out(off ? 'corner' : result); }, result === 'goal' ? 3100 : 1900);
    }
    requestAnimationFrame(tick);
  }
  Promise.all([him, bSpr, ...wallMen.map((m) => m.spr), ...rest.map((q) => q.spr), ...stadiumCrests()].filter(Boolean).map((x) => x.ready)).then(() => { if (s !== session) return; scene = buildStadium(cam, wideBox, stadiumLook(kit, rivalKit)); requestAnimationFrame(tick); });
  fp.focus({ preventScroll: true });
  return new Promise((go) => { out = go; });
}
// Both teams for the stands: their colours, names and crests
const stadiumLook = (home, away) => ({ night: stage.classList.contains('night'), cl: !!G?.cup && realCrests, home, away, teams: G ? G.teams.map((T) => ({ name: T.name, kit: T.kit, badge: T.badge })) : null });
const stadiumCrests = () => (G ? [...G.teams.map((T) => crestSprite(T.badge)), G.cup && realCrests ? sprite('cl-logo', null, 'crests/ucl-logo-white.png') : null] : []);
function concede(fp, kit) {
  // Built before the shot, so the cut is instant: a camera out on the pitch looking back at your goal
  const s = session, cut = document.createElement('canvas'), cam = camera3(v3(0.8, 1.9, -10.5), v3(0, 1.0, 0.6), 1150, 720, 430), box = visibleBox();
  const px = sharpness(box), ctx = cut.getContext('2d');
  cut.className = 'abs'; Object.assign(cut.style, { left: box.x0 + 'px', top: box.y0 + 'px', width: box.w + 'px', height: box.h + 'px', opacity: 0.002, pointerEvents: 'none' });
  cut.width = Math.ceil(box.w * px); cut.height = Math.ceil(box.h * px);
  let scene = null; // drawn when a goal goes in, so opening the save is quick
  const bSpr = ballSprite(), gSpr = glovesSprite(kit);
  fp.insertBefore(cut, fp.querySelector('.tag'));
  return (target) => {
    // The keeper's view looks out of the goal, so left and right swap
    const spot = { x: 720 - (target.x - 720) * 0.58, y: 285 + (target.y - 220) * 0.32 }, end = beatenAt(spot, 720, 415), start = performance.now();
    const hit = v3(clamp((spot.x - 720) / PPM, -3.4, 3.4), clamp((480 - spot.y) / PPM, 0.2, 2.3), 0), glove = v3((end.x - 720) / PPM, (480 - end.y) / PPM, -0.3), tilt = clamp((spot.x - 720) * 0.12, -35, 35);
    scene = buildStadium(cam, box, stadiumLook(kit, kit));
    cut.style.opacity = 1; for (const id of ['cam', 'hands']) document.getElementById(id).style.opacity = 0;
    (function tick(now) {
      if (s !== session || !cut.isConnected) return;
      const t = Math.max(0, (now - start) / 1000 - 0.18), fly = Math.min(1, Math.max(0, now - start) / 180), zoom = 1.05 + (calm.matches ? 0 : 0.2 * Math.min(1, t / 1.5));
      const P = fly < 1 ? lerp3(v3(hit.x * 0.6, hit.y * 0.7 + 0.3, -2.5), hit, fly) : v3(hit.x, hit.y + (0.11 - hit.y) * dropTo(t), Math.min(1.5, t * 7));
      ctx.setTransform(px, 0, 0, px, -box.x0 * px, -box.y0 * px);
      const mid = cam.project(v3(0, 1.1, 0));
      ctx.save(); ctx.translate(mid.x, mid.y); ctx.scale(zoom, zoom); ctx.translate(-mid.x, -mid.y);
      ctx.drawImage(scene.bg, box.x0, box.y0, box.w, box.h);
      const hop = (k) => (calm.matches ? 0 : Math.max(0, Math.sin(t * (11 + k * 2) + k * 2)) * 3);
      scene.crowd.forEach((c, k) => ctx.drawImage(c, 0, 0, c.width, c.height * (scene.crowdH / box.h), box.x0, box.y0 - hop(k), box.w, scene.crowdH));
      drawNet3(ctx, cam, fly < 1 ? null : hit, t);
      const ball = () => { const q = cam.project(P); if (q.z < NEAR || !bSpr.img.complete) return; const r = q.s * 0.17; ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(t * 5); ctx.drawImage(bSpr.img, -r, -r, 2 * r, 2 * r); ctx.restore(); };
      const gloves3 = () => { const q = cam.project(glove); if (q.z < NEAR || !gSpr.img.complete) return; const w = q.s * 0.95; ctx.save(); ctx.translate(q.x, q.y); ctx.rotate((tilt * Math.PI) / 180); ctx.drawImage(gSpr.img, -w / 2, -w / 2, w, w); ctx.restore(); };
      ball(); drawPosts3(ctx, cam); gloves3();
      ctx.restore();
      requestAnimationFrame(tick);
    })(start);
  };
}
