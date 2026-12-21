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
// When you concede, the camera cuts to the front of the goal so you see the ball hit the net behind you
// It is built before the shot and kept invisible, so there is no hitch when the ball goes in
function concede(fp, kit) {
  const s = session, cut = document.createElement('div'), $ = (id) => cut.querySelector('#' + id);
  cut.className = 'abs'; cut.style.cssText = 'inset:0;overflow:hidden;opacity:.002;pointer-events:none';
  cut.innerHTML = `<div class="abs" id="far" style="inset:0;transform-origin:720px 480px;transform:scale(1.15)">${NET('net')}<div class="abs" id="inball" style="left:666px;top:426px">${ballSvg(108)}</div><div class="abs" id="beaten" style="left:649px;top:344px">${gloves(kit)}</div></div>`;
  fp.insertBefore(cut, fp.querySelector('.tag'));
  return (target) => {
    const spot = { x: 720 - (target.x - 720) * 0.58, y: 285 + (target.y - 220) * 0.32 }, start = performance.now(), end = beatenAt(spot, 720, 415);
    $('beaten').style.transform = `translate(${end.x - 720}px,${end.y - 415}px) rotate(${clamp((spot.x - 720) * 0.12, -35, 35)}deg)`;
    cut.style.opacity = 1; for (const id of ['cam', 'arms', 'hands']) document.getElementById(id).style.opacity = 0; setScene('front');
    (function tick(now) {
      if (s !== session || !cut.isConnected) return;
      const t = Math.max(0, (now - start) / 1000 - 0.18), fly = Math.min(1, Math.max(0, now - start) / 180), y = spot.y + (452 - spot.y) * dropTo(t);
      $('inball').style.transform = `translate(${spot.x - 720}px,${y - 480}px) scale(${0.95 - 0.45 * fly}) rotate(${Math.min(t, 0.8) * 300}deg)`;
      drawNet($('net'), spot, t);
      const zoom = `scale(${1.15 + (calm.matches ? 0 : 0.25 * Math.min(1, t / 1.5))})`;
      $('far').style.transform = zoom; moveSet('front', zoom, 720, 480);
      requestAnimationFrame(tick);
    })(start);
  };
}
function takeShot({ shooter, keeper, rival, kit, rivalKit, d, shoot, keep, read = null, still = false, wall = false, title = 'One on one', angle = 0 }) {
  // The camera sits behind the shooter and looks at the goal, so from a wide square the goal is seen side on. angle: sideways squares over squares to go
  const S = VIEW[Math.min(d, 7)], room = Math.max(0, 720 - 345 * S - 40), base = clamp(angle * 220, -room, room), turn = clamp(Math.atan(angle) * 0.35, -0.3, 0.3), s = session, boot = ART.boot.replaceAll('#E14A1F', kit.c1);
  // The wall stands between the ball and one side of the goal, so you have to bend it or go over
  const wallX = wall ? 720 + base * 0.3 + (Math.random() < 0.5 ? -1 : 1) * 70 : 0, W = wall ? { l: wallX - 170, r: wallX + 170, t: 508, b: 622 } : null;
  const how = still ? (wall ? 'Flick the ball around the wall or over it' : 'Hold the ball and sway to shift the keeper, then flick') : 'Hold the ball, shuffle it one way, then flick it at goal';
  buildScenery(); setScene('front');
  scenery.querySelector('#front ellipse[cy="630"]').style.visibility = still && !wall ? 'hidden' : ''; // at a penalty the ball sits on the spot
  stage.innerHTML = `<div class="fp" id="fp"><div class="world" id="world">${NET('net', 'visibility:hidden')}</div>
    <div class="world" id="hold"><div class="abs" id="keeper" style="left:649px;top:344px">${gloves(rivalKit)}</div></div>
    ${wall ? `<div class="abs" style="left:${W.l - 6}px;top:444px;display:flex;align-items:flex-end;height:182px">${[4, 6, 3, 5].map((n) => `<span style="width:88px;display:flex;justify-content:center">${floatFig(142, n, rivalKit)}</span>`).join('')}</div>` : ''}
    <div id="rival" style="left:100px;top:420px;transform-origin:50% 90%" class="abs run">${rival ? floatFig(250, rival.num, rivalKit) : ''}</div>
    <svg class="abs" width="1440" height="900" style="left:0;top:0;pointer-events:none" aria-hidden="true"><path id="trace" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/></svg>
    <div class="abs" id="feet" style="left:0;top:0;width:1440px;height:900px;transform-origin:720px 840px;pointer-events:none"><div class="abs" id="me" style="left:440px;top:585px;transform-origin:50% 97%">${floatFig(330, shooter.num, kit)}</div></div>
    ${still && !wall ? '<div class="abs" id="spot" style="left:662px;top:814px;width:116px;height:34px;border-radius:50%;background:#fff;pointer-events:none"></div>' : ''}
    <div class="abs" id="shade" style="left:684px;top:772px;width:72px;height:20px;border-radius:50%;background:#04101F;opacity:.35;pointer-events:none"></div>
    <button class="abs" id="kickball" aria-label="Ball. Hold it and drag to shoot. With a keyboard, press A or D to sway, aim with the arrow keys and press Enter" style="left:666px;top:742px;width:108px;height:108px;border-radius:50%;touch-action:none;cursor:grab">${ballSvg(108).replace('<svg ', '<svg style="transform:scale(.64)" ')}</button>
    ${tag('left', esc(shooter.name), 'Shooting', shoot, 'var(--hot)')}${tag('right', esc(keeper.name), 'Keeping', keep, 'var(--cool)')}
    <div id="msg">${head(title, how)}</div></div>`;
  fillCrests();
  const $ = (id) => document.getElementById(id), fp = $('fp'), ball = $('kickball');
  let phase = 'ready', gaze = 0, lean = 0, pan = base, rush = 0, seen = false, bx = 720, by = 796, path = [], began = 0, aim = { x: 720 + base, y: 360 }, fly = null, steps = 0, last = performance.now(), out = null;
  const rushTime = rival ? 5.5 + rival.away * 1.1 : 0;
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
    const p = point(e);
    if (phase !== 'ready' || Math.hypot(p.x - bx, p.y - by) > 95) return;
    e.preventDefault(); try { fp.setPointerCapture(e.pointerId); } catch {}
    phase = 'hold'; seen = true; ball.style.cursor = 'grabbing';
  };
  fp.onpointermove = (e) => {
    const p = point(e);
    if (phase === 'hold') {
      gaze = clamp((p.x - 720) / 210, -1, 1);
      if (!still) { bx = clamp(p.x, 510, 930); by = clamp(p.y, 745, 825); }
      if (p.y < 705) { phase = 'draw'; began = performance.now(); path = [{ x: bx, y: by }, p]; draw(); }
    } else if (phase === 'draw') {
      const q = path[path.length - 1];
      if (Math.hypot(p.x - q.x, p.y - q.y) > 5) path.push(p);
      draw();
    }
  };
  const stop = () => { if (phase === 'draw' || phase === 'hold') { phase = 'ready'; path = []; draw(); ball.style.cursor = 'grab'; } };
  fp.onpointercancel = stop;
  fp.onpointerup = () => {
    if (phase === 'hold') return stop();
    if (phase !== 'draw') return;
    if (path[path.length - 1].y > 480 + 50 * S) { stop(); say(title, 'Flick it all the way to the goal'); } else shootNow((performance.now() - began) / 1000);
  };
  ball.onkeydown = (e) => {
    if (phase !== 'ready') return;
    const step = { ArrowLeft: [-30, 0], ArrowRight: [30, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key], sway = { a: -1, d: 1 }[e.key.toLowerCase()];
    if (sway) { gaze = sway; seen = true; }
    if (step) { e.preventDefault(); began = performance.now(); aim = { x: clamp(aim.x + step[0], 300 + base, 1140 + base), y: clamp(aim.y + step[1], 150, 470) }; path = bendAround(); draw(); }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); path = bendAround(); shootNow(0.3); }
  };
  // Keyboard shots curve past the wall by themselves
  function bendAround() {
    const push = wall ? (aim.x < wallX ? -1 : 1) * 330 : 0;
    return [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => ({ x: bx + (aim.x - bx) * t + push * 4 * t * (1 - t) * 0.6, y: by + (aim.y - by) * t }));
  }
  function shootNow(drawTime) {
    if (path.length < 2) return stop();
    const line = smoothPath(path);
    fly = { t: 0, ...resolveShot({ path: line, drawTime, lean, pan, d, shoot, keep, read, cosT: Math.cos(turn) }) };
    if (W) { const i = fly.route.findIndex((p) => p.x > W.l + 12 && p.x < W.r - 12 && p.y > W.t + 14 && p.y < W.b - 30); if (i > 0) { fly.result = 'wall'; fly.route = fly.route.slice(0, i + 1); fly.time *= 0.5; } }
    fly.kmh = Math.round(clamp(132 - drawTime * 75, 60, 122) / pace(shoot));
    const side = Math.sign(fly.spot.x - fly.from) || 1, end = fly.result === 'saved' ? fly.spot : fly.result === 'corner' ? { x: fly.spot.x - side * 45, y: fly.spot.y + 10 } : beatenAt(fly.spot, fly.from, 415);
    fly.diveX = end.x - 720; fly.diveY = end.y - 415; fly.tilt = side * Math.min(40, Math.abs(fly.spot.x - fly.from) * 0.2);
    path = []; draw();
    // Set pieces start with a run up
    if (still && !calm.matches) { phase = 'run'; steps = 0; } else kick();
  }
  function kick() {
    phase = 'fly'; const me = $('me'); me.classList.remove('run'); me.classList.add('kick'); me.style.transition = 'transform .22s ease-out'; me.style.transform = 'translate(0,-18px) rotate(4deg)';
  }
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
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    let zoom = 1;
    if (phase === 'ready' || phase === 'hold' || phase === 'draw') {
      // Everything slows down while you flick, so a good shot feels like yours
      const slow = phase === 'draw' ? 0.4 : 1, want = gaze * 140, fooled = Math.abs(lean) > 20 && want * lean < lean * lean;
      lean += (want - lean) * (1 - Math.exp(-dt * slow * keep * (fooled ? 0.004 : 0.03)));
      if (phase !== 'draw' && !calm.matches) pan += (base - gaze * 24 - pan) * (1 - Math.exp(-dt * 6));
      if (rival) rush = Math.min(1, rush + (dt * slow) / rushTime);
      if (phase === 'ready' && !still) { bx += (720 - bx) * (1 - Math.exp(-dt * 8)); by += (796 - by) * (1 - Math.exp(-dt * 8)); }
      $('keeper').style.transform = `translateX(${lean}px) rotate(${lean * 0.07}deg)`;
      ball.style.transform = `translate(${bx - 720}px,${by - 796}px) rotate(${(bx - 720) * 1.1}deg)`;
      $('shade').style.transform = `translate(${bx - 720}px,${by - 796 + 48}px)`;
      $('feet').style.transform = still ? 'translate(0,90px) scale(1.12)' : `translate(${(bx - 720) * 0.8}px,${(by - 796) * 0.4}px)`;
      if (rush >= 1) { path = []; draw(); finish('block'); }
    }
    $('rival').style.transform = `translate(${rush * 400}px,${rush * 170}px) scale(${0.5 + rush * 0.8})`;
    if (phase === 'run') {
      steps = Math.min(1, steps + dt / 0.6);
      const back = 1 - steps; $('me').classList.add('run');
      $('feet').style.transform = `translate(0,${90 * back - Math.abs(Math.sin(steps * 14)) * 12}px) scale(${1 + 0.12 * back})`;
      if (steps === 1) kick();
    } else if (fly) {
      fly.t = calm.matches ? fly.time + 0.4 : fly.t + dt;
      const k = Math.min(1, fly.t / fly.time), ease = 1 - Math.pow(1 - k, 1.6), n = fly.route.length - 1, i = Math.min(n - 1, Math.floor(ease * n)), m = ease * n - i;
      let x = fly.route[i].x + (fly.route[i + 1].x - fly.route[i].x) * m, y = fly.route[i].y + (fly.route[i + 1].y - fly.route[i].y) * m;
      const after = clamp((fly.t - fly.time) / 0.4, 0, 1), end = fly.result === 'wall' ? 0.35 : 1;
      zoom = calm.matches ? 1 : 1 + 0.14 * ease * end;
      const inNet = fly.result === 'goal' && k === 1 ? fly.t - fly.time : 0;
      if (inNet) { y += (480 - 28 * S - y) * dropTo(inNet); zoom += calm.matches ? 0 : 0.3 * Math.min(1, inNet / 0.5); $('net').style.visibility = ''; $('hold').style.zIndex = 1; drawNet($('net'), fly.spot, inNet); }
      if (fly.result === 'post' || fly.result === 'corner') { x += (x > 720 + pan ? 1 : -1) * 190 * after; y += (fly.result === 'corner' ? -60 : 120) * after; }
      if (fly.result === 'wall') { x += (x > 720 + pan ? 1 : -1) * 120 * after; y += 150 * after * after; }
      const at = (v, o) => o + (v - o) * zoom;
      ball.style.transform = `translate(${at(x, 720 + pan) - 720}px,${at(y, 480) - 796}px) scale(${(1 - (1 - 0.4 * S) * ease * end) * zoom * (1 - 0.2 * Math.min(1, inNet * 5))}) rotate(${ease * 720}deg)`;
      const floor = fly.route[0].y + (480 - fly.route[0].y) * ease * end;
      $('shade').style.transform = `translate(${at(x, 720 + pan) - 720}px,${at(floor, 480) - 796 + 14}px) scale(${1 - 0.65 * ease * end})`;
      $('feet').style.transform = `translate(${(bx - 720) * 0.8}px,${ease * 120}px)`; if ($('spot')) $('spot').style.transform = `translateY(${ease * 120}px)`;
      const g = clamp((fly.t - 0.1) / (fly.time - 0.1), 0, 1), glide = 1 - (1 - g) * (1 - g), from = fly.from - 720;
      if (fly.result !== 'wall') $('keeper').style.transform = `translate(${from + (fly.diveX - from) * glide}px,${fly.diveY * glide - Math.sin(Math.PI * g) * 26}px) rotate(${fly.tilt * glide}deg)`;
      if (k === 1 && phase === 'fly') finish(fly.result);
    }
    const view = `translateX(${pan}px) perspective(9000px) rotateY(${turn}rad) scale(${S * zoom})`;
    $('world').style.transform = $('hold').style.transform = view; moveSet('front', view, 720, 480);
    requestAnimationFrame(tick);
  }
  ball.focus({ preventScroll: true });
  requestAnimationFrame(tick);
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
// Other players stand further up the pitch, small with distance. At a penalty they wait outside the box
function others(pen, wall, num, kit, rivalKit, ox = 0) {
  const spots = pen ? [[-520, 9, 1], [-380, 10.5, 0], [-250, 9.5, 1], [300, 10, 1], [430, 9, 0], [560, 10.5, 1]] : wall ? [[-560, 7.5, 1], [400, 9, 0], [540, 6.5, 1], [250, 11, 1]] : [[-470, 6, 0], [-260, 9.5, 1], [360, 7.5, 1], [540, 5, 0], [150, 11, 0]];
  const nums = [2, 3, 4, 5, 6, 7, 8, 10, 11, 14, 17, 19].filter((n) => n !== num);
  return spots.filter(([x]) => Math.abs(x - ox) > 160).map(([x, z, theirs], i) => { const size = 600 / z; return `<div class="abs idle" style="--d:${-i * 0.37}s;left:${720 + x - size / 2}px;top:${groundAt(z) - size * 0.93}px">${floatFig(size, nums[(i * 5) % nums.length], theirs ? rivalKit : kit)}</div>`; }).join('');
}
function saveShot({ shooter, keeper, kit, rivalKit, d, shoot, keep, level, wall = false, still = wall, title = 'You’re in goal', angle = 0 }) {
  // A penalty is taken from the spot, so he stands as far back as the spot on the grass
  const pen = still && !wall, s = session, z = pen ? 3.2 : clamp(d, 1.5, 8), ox = pen ? 0 : clamp(angle * 520, -440, 440), ground = groundAt(z), size = clamp(600 / z, 96, 380), k = Math.min(d, 7), o = edge(kit);
  buildScenery(); setScene('behind');
  stage.innerHTML = `<div class="fp" id="fp" tabindex="0" aria-label="You are in goal. Move your gloves with the mouse, a finger or the arrow keys" style="cursor:none"><div class="abs" id="cam" style="inset:0;transform-origin:720px 900px;will-change:transform">
      ${others(pen, wall, shooter.num, kit, rivalKit, ox)}
      <div class="abs${still ? '' : ' run'}" id="man" style="left:${720 + ox - size / 2}px;top:${ground - size * 0.93}px;transform-origin:50% 93%">${floatFig(size, shooter.num, rivalKit)}</div>
      ${wall ? `<div class="abs" style="left:${350 + ox * 0.55}px;top:${ground - 40}px;display:flex">${[4, 6, 3].map((n) => `<span style="width:96px;display:flex;justify-content:center">${floatFig(158, n, kit)}</span>`).join('')}</div>` : ''}
      <div class="abs" id="shade" style="left:666px;top:0;width:108px;height:30px;border-radius:50%;background:#04101F;opacity:.4"></div>
      <div class="abs" id="shotball" style="left:666px;top:0;width:108px;height:108px">${ballSvg(108)}</div>${ART.frame}</div>
    <svg class="abs" id="arms" width="1440" height="900" style="left:0;top:0;pointer-events:none" aria-hidden="true"><g stroke-linecap="round"><path id="armL" stroke="${o}" stroke-width="84"/><path id="armL2" stroke="${kit.c1}" stroke-width="74"/><path id="armR" stroke="${o}" stroke-width="84"/><path id="armR2" stroke="${kit.c1}" stroke-width="74"/></g></svg>
    <div class="abs" id="hands" style="left:560px;top:430px;width:320px;height:180px;pointer-events:none"><svg id="gloves" width="320" height="180" viewBox="0 0 320 180" style="overflow:visible" aria-hidden="true"><g transform="translate(156 8) scale(-1 1) rotate(8 66 100)">${glove(kit.c1)}</g><g transform="translate(164 8) rotate(8 66 100)">${glove(kit.c1)}</g></svg></div>
    ${tag('left', esc(shooter.name), 'Shooting', shoot, 'var(--hot)')}${tag('right', esc(keeper.name), 'Keeping', keep, 'var(--cool)')}
    <div id="msg">${head(title, still ? 'Wait for his run up, then follow the ball. He may fake one way' : 'Follow the ball with your gloves. He may fake one way first')}</div></div>`;
  fillCrests();
  const $ = (id) => document.getElementById(id), fp = $('fp');
  const fake = Math.random() < ({ Easy: 0.3, Medium: 0.5, Hard: 0.7 }[level] || 0.5), run = (still ? 2.3 : 1.7) + Math.random() * 0.8, jog = still ? 1.1 : run; // when he strikes it, and how long he runs before that
  const T = FLIGHT[k] * pace(shoot - 3) + ({ Easy: 0.12, Hard: -0.06 }[level] || 0);
  const side = Math.random() < 0.5 ? -1 : 1, spread = ((100 - shoot) * 2 + d * 12) * (Math.random() + Math.random() - 1);
  const wide = Math.random() < 0.04 + d * 0.025 + (90 - shoot) * 0.004;
  const target = wide ? { x: side < 0 ? 30 : 1410, y: 220 + Math.random() * 300 } : { x: clamp(720 + side * (90 + Math.pow(Math.random(), 0.7) * 400) + spread, 200, 1240), y: 220 + Math.random() * 480 };
  const tell = fake ? -side : side, curl = shoot >= 84 && Math.random() < 0.7 ? clamp((shoot - 82) / 14, 0, 1) : 0, bend = curl ? (Math.random() < 0.65 ? -side : side) * (60 + curl * 120) * (0.75 + Math.random() * 0.25) : (Math.random() - 0.5) * 30, top = 900 + keep * 6, R = 98 + keep * 0.28, depth = 2.9 + k * 0.3 - keep * 0.01; // better keepers read the flight sooner
  let t = 0, want = { x: 720, y: 640 }, pos = { x: 720, y: 640 }, over = 0, result = null, off = null, last = performance.now(), out = null;
  const beaten = wide ? null : concede(fp, kit);
  fp.onpointermove = fp.onpointerdown = (e) => { const b = fp.getBoundingClientRect(); want = { x: clamp(((e.clientX - b.left) / b.width) * 1440, 150, 1290), y: clamp(((e.clientY - b.top) / b.height) * 900, 170, 780) }; };
  fp.onkeydown = (e) => { const v = { ArrowLeft: [-170, 0], ArrowRight: [170, 0], ArrowUp: [0, -130], ArrowDown: [0, 130] }[e.key]; if (v) { e.preventDefault(); want = { x: clamp(want.x + v[0], 150, 1290), y: clamp(want.y + v[1], 170, 780) }; } };
  const place = (id, x, y, sc, extra = '') => { $(id).style.transform = `translate(${x - 720}px,${y}px) scale(${sc})${extra}`; };
  function tick(now) {
    if (s !== session || !fp.isConnected) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    // Gloves ease towards the pointer, up to a top speed, so they feel quick but not glued to it
    if (!result) {
      const gx = want.x - pos.x, gy = want.y - pos.y, gap = Math.hypot(gx, gy), go = Math.min(gap * (1 - Math.exp(-dt * 20)), top * dt);
      if (gap > 0.5) { pos.x += (gx / gap) * go; pos.y += (gy / gap) * go; }
    }
    const lean = (pos.x - 720) / 570;
    $('hands').style.transform = `translate(${pos.x - 720}px,${pos.y - 520}px) rotate(${lean * 16}deg)`;
    for (const [id, dir] of [['armL', -1], ['armR', 1]]) {
      const a = (lean * 16 * Math.PI) / 180, hx = pos.x + dir * 82 * Math.cos(a) - 74 * Math.sin(a), hy = pos.y + 74 * Math.cos(a) + dir * 82 * Math.sin(a), sx = 720 + dir * 210 + lean * 260;
      const path = `M${hx} ${hy}Q${(hx + sx) / 2 + dir * 60} ${(hy + 960) / 2 + 30} ${sx} 980`;
      $(id).setAttribute('d', path); $(id + '2').setAttribute('d', path); $(id).style.fill = $(id + '2').style.fill = 'none';
    }
    const view = calm.matches ? '' : `translate(${-lean * 34}px,${(520 - pos.y) * 0.04}px) rotate(${lean * -1.6}deg) scale(1.06)`;
    if (result !== 'goal' || $('cam').style.opacity !== '0') { $('cam').style.transform = view; moveSet('behind', view, 720, 900, -12); }

    // Run up: he jogs in, then leans. A fake leans away from where the ball will go
    const f = clamp((t - run) / T, 0, 1), near = clamp((t - run + jog) / jog, 0, 1), running = near > 0 && t < run, zt = z + (1 - near) * 1.5, sc = z / zt, gy = groundAt(zt);
    const late = clamp((t - run + 0.5) / 0.32, 0, 1), px = 720 + (still ? -size * 0.16 - (1 - near) * 50 : (1 - near) * -tell * 60) + tell * late * size * 0.14;
    $('man').style.transform = `translate(${px - 720}px,${gy - ground - (running ? Math.abs(Math.sin(t * 15)) * size * 0.02 : 0)}px) scale(${sc}) rotate(${tell * late * 11}deg)`;
    if (still && running) $('man').classList.add('run');
    if (t >= run && !$('man').classList.contains('kick')) { $('man').classList.remove('run'); $('man').classList.add('kick'); }

    // The ball grows as it comes closer, the way it would for a real keeper
    const e = f / (f + (1 - f) * depth), small = clamp(0.62 / z, 0.1, 0.36), sx = (still ? 720 : px + size * 0.16 * sc) + ox, sy = (still ? ground : gy) - 54 * small;
    let bx = sx + (target.x - sx) * e + bend * Math.sin(Math.PI * f), by = sy + (target.y - sy) * e - Math.sin(Math.PI * e) * 30, grow = small + (1.2 - small) * e, spin = still && !f ? 0 : t * 500 * (f > 0 ? 1 : 0.4);
    if (result) {
      over += dt;
      if (result === 'saved' && off) { bx = off.x + off.vx * over; by = off.y + off.vy * over + 900 * over * over; grow = 1.2 - Math.min(0.5, over * 0.6); }
      else if (result === 'saved') { bx = pos.x; by = pos.y + 16; grow = 1.1; spin = 0; }
      else { grow = 1.2 + over * 0.5; by += 260 * over * over; $('shotball').style.opacity = clamp(1.4 - over * 1.6, 0, 1); }
    }
    place('shotball', bx, by - 54, grow, ` rotate(${spin}deg)`);
    const floor = groundAt(1 + (z - 1) * (1 - f)), low = Math.min(860, floor);
    place('shade', bx, low - 15, grow * 0.9); $('shade').style.opacity = result ? 0 : 0.35 * (1 - f * 0.6);
    if (f >= 1 && !result) {
      const gap = Math.hypot(pos.x - target.x, pos.y - target.y);
      result = wide ? 'wide' : gap < R ? 'saved' : 'goal';
      if (result === 'saved' && gap > R * 0.8) { const dx = target.x - pos.x || side; off = { x: target.x, y: target.y, vx: Math.sign(dx) * 700, vy: -420 }; }
      if (result === 'saved') { $('gloves').classList.add('pop'); fp.classList.add('cheer'); }
      const kmh = `, ${Math.round(104 / pace(shoot - 3))} km/h`;
      $('msg').innerHTML = { saved: head(off ? 'Tipped away!' : 'What a save!', (fake ? 'You didn’t fall for the fake' : off ? 'Just got a hand to it' : 'Safe hands') + kmh, true), goal: head('Goal', (fake ? `${esc(shooter.name)} sold you the fake` : gap < R * 1.6 ? 'So close' : 'Right in the corner') + kmh, true), wide: head('Wide!', 'Let off', true) }[result];
      if (result === 'goal' && !calm.matches) { const red = document.createElement('div'); red.className = 'abs'; red.style.cssText = 'inset:0;background:#E5391B;pointer-events:none'; fp.append(red); red.animate([{ opacity: 0.55 }, { opacity: 0 }], { duration: 700, fill: 'forwards' }); $('cam').lastElementChild.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.025)' }, { transform: 'scale(.99)' }, { transform: 'scale(1)' }], { duration: 420 }); }
      if (result === 'goal') setTimeout(() => { if (s === session) beaten(target); }, 380);
      if (result !== 'wide') cheer(result === 'saved' ? 0.4 : 0.55);
      setTimeout(() => { if (s === session) out(off ? 'corner' : result); }, result === 'goal' ? 3100 : 1900);
    }
    requestAnimationFrame(tick);
  }
  fp.focus({ preventScroll: true });
  requestAnimationFrame(tick);
  return new Promise((go) => { out = go; });
}
