// The two first person views: taking a shot, and keeping one out
const VIEW = [0, 1.3, 1.08, 0.92, 0.78, 0.66, 0.56, 0.5];      // how big the goal looks from each distance
const KEEPER_EDGE = [0, 1.33, 1.5, 1.72, 1.95, 2.25, 2.6, 2.7]; // how much distance helps the keeper
const head = (title, text, done) => `<div class="abs head${done ? ' done' : ''}" aria-live="polite"><div><h1>${title}</h1><p>${text}</p></div></div>`;
const tag = (side, name, what, n, colour) => `<div class="abs tag" style="${side}:32px"><div><strong>${name}</strong>${what}</div><b style="color:${colour}">${n}</b></div>`;

// Works out where a drawn shot ends up. x from 375 to 1065 and y from 250 to 480 is the goal.
function resolveShot({ path, drawTime, lean, pan, d, shoot, keep, read = null }) {
  const S = VIEW[Math.min(d, 7)], start = path[0], end = path[path.length - 1];
  const time = clamp(0.3 + drawTime * 0.65, 0.4, 0.95) * (0.86 + d * 0.05);
  const error = ((100 - shoot) * 1.1 + Math.max(0, 0.95 - time) * 22) / S;
  const wobble = () => (Math.random() + Math.random() - 1) * error;
  const dx = wobble(), dy = wobble() * 0.8;
  const spot = { x: 720 + (end.x - pan - 720) / S + dx, y: Math.min(470, 480 + (end.y - 480) / S + dy) };
  const route = path.map((p, i) => { const t = i / (path.length - 1); return { x: p.x + dx * S * t, y: p.y + dy * S * t }; });
  const len = Math.hypot(end.x - start.x, end.y - start.y) || 1;
  const bend = Math.max(...path.map((p) => Math.abs((end.x - start.x) * (start.y - p.y) - (start.x - p.x) * (end.y - start.y)) / len));
  const from = 720 + lean, gap = Math.hypot(spot.x - from, (spot.y - 385) * 0.7) + Math.min(60, bend * 0.5);
  let reachPx = (80 + keep * 1.9 * time) * (0.6 + Math.random()) * KEEPER_EDGE[Math.min(d, 7)];
  if (read !== null) reachPx *= (spot.x < 605 ? -1 : spot.x > 835 ? 1 : 0) === read ? 1.4 : 0.75;
  const inside = spot.x >= 375 && spot.x <= 1065 && spot.y >= 250, post = spot.x > 363 && spot.x < 1077 && spot.y > 238;
  const result = !inside ? (post ? 'post' : 'wide') : gap < reachPx ? 'saved' : 'goal';
  return { result, spot, route, time, from, bend, reachPx, S };
}

function takeShot({ shooter, keeper, rival, kit, rivalKit, d, shoot, keep, read = null, title = 'Fool the keeper' }) {
  const S = VIEW[Math.min(d, 7)], s = session, boot = ART.boot.replaceAll('#E14A1F', kit.c1);
  stage.innerHTML = `<div class="fp" id="fp"><div class="world" id="world">${ART.stands}${ART.field}<div class="abs" id="keeper" style="left:622px;top:292px">${fig(196, keeper.num, rivalKit, true)}</div></div>
    <div id="rival" style="left:100px;top:420px;transform-origin:50% 90%" class="abs run">${rival ? fig(250, rival.num, rivalKit) : ''}</div>
    <svg class="abs" width="1440" height="900" style="left:0;top:0;pointer-events:none" aria-hidden="true"><path id="trace" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1 17"/></svg>
    <svg class="abs" width="180" height="280" style="left:470px;top:722px;transform:rotate(5deg);pointer-events:none" aria-hidden="true">${boot}</svg>
    <svg class="abs" id="foot" width="180" height="280" style="left:790px;top:740px;transform:rotate(8deg);transition:transform .25s ease-out;pointer-events:none" aria-hidden="true">${boot}</svg>
    <button class="abs" id="kickball" aria-label="Ball. Drag it to draw your shot, or aim with the arrow keys and press Enter" style="left:666px;top:742px;width:108px;height:108px;border-radius:50%;touch-action:none">${ballSvg(108)}</button>
    ${tag('left', esc(shooter.name), 'Shooting', shoot, 'var(--hot)')}${tag('right', esc(keeper.name), 'Keeping', keep, 'var(--cool)')}
    <div id="msg">${head(title, 'Look one way, then drag the ball the other')}</div></div>`;
  fillCrests();
  const $ = (id) => document.getElementById(id), fp = $('fp'), ball = $('kickball');
  let phase = 'ready', gaze = 0, lean = 0, pan = 0, rush = 0, seen = false, path = [], began = 0, aim = { x: 720, y: 360 }, fly = null, last = performance.now(), out = null;
  const rushTime = rival ? 3.2 + rival.away * 0.9 : 0;
  const draw = () => $('trace').setAttribute('d', path.map((p, i) => (i ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1)).join(''));
  const point = (e) => { const b = fp.getBoundingClientRect(); return { x: ((e.clientX - b.left) / b.width) * 1440, y: ((e.clientY - b.top) / b.height) * 900 }; };
  const say = (t, text, done) => { $('msg').innerHTML = head(t, text, done); };
  fp.onpointermove = (e) => {
    if (phase !== 'ready' && phase !== 'draw') return;
    const p = point(e); seen = true; gaze = clamp((p.x - 720) / (345 * S), -1, 1);
    if (phase === 'draw') { const q = path[path.length - 1]; if (Math.hypot(p.x - q.x, p.y - q.y) > 6) path.push(p); draw(); }
  };
  fp.onpointerdown = (e) => {
    const p = point(e);
    if (phase !== 'ready' || Math.hypot(p.x - 720, p.y - 796) > 85) return;
    e.preventDefault(); try { fp.setPointerCapture(e.pointerId); } catch {}
    path = [{ x: 720, y: 796 }]; began = performance.now(); phase = 'draw';
  };
  const stop = () => { if (phase === 'draw') { phase = 'ready'; path = []; draw(); } };
  fp.onpointercancel = stop;
  fp.onpointerup = () => {
    if (phase !== 'draw') return;
    if (path[path.length - 1].y > 480 + 60 * S) { stop(); say(title, 'Draw all the way to the goal'); } else shootNow((performance.now() - began) / 1000);
  };
  ball.onkeydown = (e) => {
    const step = { ArrowLeft: [-30, 0], ArrowRight: [30, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key];
    if (phase !== 'ready') return;
    if (step) { e.preventDefault(); aim = { x: clamp(aim.x + step[0], 300, 1140), y: clamp(aim.y + step[1], 150, 470) }; path = [{ x: 720, y: 796 }, aim]; draw(); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); path = [{ x: 720, y: 796 }, aim]; shootNow(0.35); }
  };
  function shootNow(drawTime) {
    if (path.length < 2) return stop();
    fly = { t: 0, ...resolveShot({ path, drawTime, lean, pan, d, shoot, keep, read }) };
    const side = Math.sign(fly.spot.x - fly.from) || 1, far = Math.abs(fly.spot.x - fly.from);
    fly.diveX = fly.result === 'saved' ? fly.spot.x - 720 - side * 88 : lean + side * Math.min(far * 0.7, fly.reachPx * 0.6);
    fly.diveY = fly.result === 'saved' ? (fly.spot.y - 385) * 0.7 : 0; fly.tilt = side * Math.min(72, far * 0.4);
    path = []; draw(); phase = 'fly'; beep('kick'); $('foot').style.transform = 'translate(-70px,-60px) rotate(-14deg)';
  }
  function finish(result) {
    phase = 'done';
    const wrong = fly && lean * (fly.spot.x - 720) < 0 && Math.abs(lean) > 35;
    const text = { goal: ['GOAL!', wrong ? 'You sent him the wrong way' : fly?.bend > 70 ? 'He never saw the bend' : 'Too good for him'], saved: ['Saved!', fly?.time > 0.85 ? 'He had time to get there' : 'He read it'], wide: ['Missed!', 'Off target'], post: ['Off the post!', 'So close'], block: ['Blocked!', rival ? `${esc(rival.name)} got there first` : ''] }[result];
    say(text[0], text[1], true); beep(result === 'goal' ? 'goal' : 'groan');
    if (result === 'goal') fp.classList.add('cheer');
    setTimeout(() => { if (s === session) out(result); }, 1900);
  }
  function tick(now) {
    if (s !== session || !fp.isConnected) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (phase === 'ready' || phase === 'draw') {
      const want = gaze * 135, fooled = Math.abs(lean) > 20 && want * lean < lean * lean;
      lean += (want - lean) * (1 - Math.exp(-dt * keep * (fooled ? 0.003 : 0.018)));
      if (phase === 'ready' && !calm.matches) pan += (-gaze * 24 - pan) * (1 - Math.exp(-dt * 6));
      if (seen && rival) rush = Math.min(1, rush + dt / rushTime);
      $('keeper').style.transform = `translateX(${lean}px) rotate(${lean * 0.06}deg)`;
      if (rush >= 1) { path = []; draw(); finish('block'); }
    }
    $('rival').style.transform = `translate(${rush * 400}px,${rush * 170}px) scale(${0.5 + rush * 0.8})`;
    $('world').style.transform = `translateX(${pan}px) scale(${S})`;
    if (fly) {
      fly.t = calm.matches ? fly.time + 0.4 : fly.t + dt;
      const k = Math.min(1, fly.t / fly.time), ease = 1 - Math.pow(1 - k, 1.6), n = fly.route.length - 1, i = Math.min(n - 1, Math.floor(ease * n)), m = ease * n - i;
      let x = fly.route[i].x + (fly.route[i + 1].x - fly.route[i].x) * m, y = fly.route[i].y + (fly.route[i + 1].y - fly.route[i].y) * m;
      const after = clamp((fly.t - fly.time) / 0.4, 0, 1);
      if (fly.result === 'goal') y += (480 - 18 * S - y) * after * after;
      if (fly.result === 'post') { x += (x > 720 ? 1 : -1) * 130 * after; y += 120 * after; }
      ball.style.transform = `translate(${x - 720}px,${y - 796}px) scale(${1 - (1 - 0.4 * S) * ease}) rotate(${ease * 540}deg)`;
      const g = clamp((fly.t - 0.12) / (fly.time - 0.12), 0, 1), glide = 1 - (1 - g) * (1 - g), from = fly.from - 720;
      $('keeper').style.transform = `translate(${from + (fly.diveX - from) * glide}px,${fly.diveY * glide}px) rotate(${fly.tilt * glide}deg)`;
      if (k === 1 && phase === 'fly') finish(fly.result);
    }
    requestAnimationFrame(tick);
  }
  ball.focus({ preventScroll: true });
  requestAnimationFrame(tick);
  return new Promise((go) => { out = go; });
}

/* ---------- in goal ---------- */
const FLIGHT = [0, 0.6, 0.68, 0.76, 0.87, 0.98, 1.1, 1.2]; // seconds for the ball to arrive from each distance
// One glove, drawn as thick rounded fingers on a palm. The left hand is the same thing flipped
function glove(colour) {
  const fingers = 'M34 74L24 34M54 68L50 20M76 68L78 18M97 74L106 32M108 104L134 78';
  return `<path d="${fingers}" stroke="#10223F" stroke-width="27" stroke-linecap="round"/><rect x="18" y="58" width="96" height="84" rx="30" fill="#10223F"/><path d="${fingers}" stroke="#fff" stroke-width="19" stroke-linecap="round"/><rect x="22" y="62" width="88" height="76" rx="26" fill="#fff"/><path d="M34 70L27 42M54 64L51 32M76 64L77 30M97 70L103 42" stroke="${colour}" stroke-width="7" stroke-linecap="round"/><rect x="36" y="86" width="60" height="30" rx="13" fill="${colour}"/><rect x="26" y="130" width="80" height="26" rx="9" fill="${colour}" stroke="#10223F" stroke-width="5"/>`;
}
// Taller posts, so the camera can tilt without showing where they end
ART.frame = ART.frame.replaceAll('M106 900V110H1334V900', 'M106 1020V110H1334V1020').replace('style="', 'style="overflow:visible;');
const groundAt = (z) => 330 + 620 / z;
function saveShot({ shooter, keeper, kit, rivalKit, d, shoot, keep, level, title = 'You’re in goal' }) {
  const s = session, z = clamp(d, 1.5, 8), ground = groundAt(z), size = clamp(600 / z, 96, 380), k = Math.min(d, 7), o = edge(kit);
  stage.innerHTML = `<div class="fp" id="fp" tabindex="0" aria-label="You are in goal. Move your gloves with the mouse, a finger or the arrow keys" style="cursor:none"><div class="abs" id="cam" style="inset:0;transform-origin:720px 900px;will-change:transform"><div class="abs" style="inset:0;transform:translateY(-12px)">${ART.stands}${ART.kfield}</div>
      <div class="abs run" id="man" style="left:${720 - size / 2}px;top:${ground - size * 0.93}px;transform-origin:50% 93%">${fig(size, shooter.num, rivalKit)}</div>
      <svg class="abs" id="ring" width="1440" height="900" style="left:0;top:0;opacity:0;pointer-events:none" aria-hidden="true"><circle r="60" fill="rgba(255,210,63,.16)" stroke="#FFD23F" stroke-width="7" stroke-dasharray="26 14"/></svg>
      <div class="abs" id="shade" style="left:666px;top:0;width:108px;height:30px;border-radius:50%;background:#04101F;opacity:.4"></div>
      <div class="abs" id="shotball" style="left:666px;top:0;width:108px;height:108px">${ballSvg(108)}</div>${ART.frame}</div>
    <svg class="abs" width="1440" height="900" style="left:0;top:0;pointer-events:none" aria-hidden="true"><g stroke-linecap="round"><path id="armL" stroke="${o}" stroke-width="84"/><path id="armL2" stroke="${kit.c1}" stroke-width="74"/><path id="armR" stroke="${o}" stroke-width="84"/><path id="armR2" stroke="${kit.c1}" stroke-width="74"/></g></svg>
    <div class="abs" id="hands" style="left:560px;top:430px;width:320px;height:180px;pointer-events:none"><svg id="gloves" width="320" height="180" viewBox="0 0 320 180" style="overflow:visible" aria-hidden="true"><g transform="translate(156 8) scale(-1 1) rotate(8 66 100)">${glove(kit.c1)}</g><g transform="translate(164 8) rotate(8 66 100)">${glove(kit.c1)}</g></svg></div>
    ${tag('left', esc(shooter.name), 'Shooting', shoot, 'var(--hot)')}${tag('right', esc(keeper.name), 'Keeping', keep, 'var(--cool)')}
    <div id="msg">${head(title, 'Follow the ball with your gloves. He may fake one way first')}</div></div>`;
  fillCrests();
  const $ = (id) => document.getElementById(id), fp = $('fp');
  const fake = Math.random() < ({ Easy: 0.3, Medium: 0.5, Hard: 0.7 }[level] || 0.5), run = 1.7 + Math.random() * 0.8;
  const T = FLIGHT[k] * (1 - (shoot - 88) * 0.004) + ({ Easy: 0.12, Hard: -0.06 }[level] || 0);
  // Better keepers see where it is going sooner
  const seen = clamp(0.62 - keep * 0.0045, 0.12, 0.5);
  const side = Math.random() < 0.5 ? -1 : 1, spread = ((100 - shoot) * 2 + d * 12) * (Math.random() + Math.random() - 1);
  const wide = Math.random() < 0.04 + d * 0.025 + (90 - shoot) * 0.004;
  const target = wide ? { x: side < 0 ? 30 : 1410, y: 220 + Math.random() * 300 } : { x: clamp(720 + side * (90 + Math.pow(Math.random(), 0.7) * 400) + spread, 200, 1240), y: 220 + Math.random() * 480 };
  const tell = fake ? -side : side, bend = (Math.random() - 0.5) * 110, top = 900 + keep * 6, R = 92 + keep * 0.25, depth = 2.2 + k * 0.35;
  let t = 0, want = { x: 720, y: 640 }, pos = { x: 720, y: 640 }, over = 0, result = null, off = null, last = performance.now(), out = null;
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
    if (!calm.matches) $('cam').style.transform = `translate(${-lean * 34}px,${(520 - pos.y) * 0.04}px) rotate(${lean * -1.6}deg) scale(1.06)`;

    // Run up: he jogs in, then leans. A fake leans away from where the ball will go
    const f = clamp((t - run) / T, 0, 1), near = clamp(t / run, 0, 1), zt = z + (1 - near) * 1.5, sc = z / zt, gy = groundAt(zt);
    const late = clamp((t - run + 0.5) / 0.32, 0, 1), px = 720 + (1 - near) * -tell * 60 + tell * late * size * 0.14;
    $('man').style.transform = `translate(${px - 720}px,${gy - ground - (t < run ? Math.abs(Math.sin(t * 15)) * size * 0.02 : 0)}px) scale(${sc}) rotate(${tell * late * 11}deg)`;
    if (t >= run && !$('man').classList.contains('kick')) { $('man').classList.remove('run'); $('man').classList.add('kick'); beep('kick'); }

    // The ball grows as it comes closer, the way it would for a real keeper
    const e = f / (f + (1 - f) * depth), small = clamp(0.62 / z, 0.1, 0.36), sx = px + size * 0.16 * sc, sy = gy - 54 * small;
    let bx = sx + (target.x - sx) * e + bend * Math.sin(Math.PI * e), by = sy + (target.y - sy) * e - Math.sin(Math.PI * e) * 30, grow = small + (1.2 - small) * e, spin = t * 500 * (f > 0 ? 1 : 0.4);
    if (result) {
      over += dt;
      if (result === 'saved' && off) { bx = off.x + off.vx * over; by = off.y + off.vy * over + 900 * over * over; grow = 1.2 - Math.min(0.5, over * 0.6); }
      else if (result === 'saved') { bx = pos.x; by = pos.y + 16; grow = 1.1; spin = 0; }
      else { grow = 1.2 + over * 0.5; by += 260 * over * over; $('shotball').style.opacity = clamp(1.4 - over * 1.6, 0, 1); }
    }
    place('shotball', bx, by - 54, grow, ` rotate(${spin}deg)`);
    const floor = groundAt(1 + (z - 1) * (1 - f)), low = Math.min(860, floor);
    place('shade', bx, low - 15, grow * 0.9); $('shade').style.opacity = result ? 0 : 0.35 * (1 - f * 0.6);
    const ring = $('ring').firstChild, show = f > seen && !result;
    $('ring').style.opacity = show ? 1 : 0;
    ring.setAttribute('cx', target.x); ring.setAttribute('cy', target.y); ring.setAttribute('r', 150 - 85 * clamp((f - seen) / (1 - seen), 0, 1));

    if (f >= 1 && !result) {
      const gap = Math.hypot(pos.x - target.x, pos.y - target.y);
      result = wide ? 'wide' : gap < R ? 'saved' : 'goal';
      if (result === 'saved' && gap > R * 0.55) { const dx = target.x - pos.x || side; off = { x: target.x, y: target.y, vx: Math.sign(dx) * 700, vy: -420 }; }
      if (result === 'saved') { $('gloves').classList.add('pop'); fp.classList.add('cheer'); }
      $('msg').innerHTML = { saved: head(off ? 'Tipped away!' : 'What a save!', fake ? 'You didn’t fall for the fake' : off ? 'Just got a hand to it' : 'Safe hands', true), goal: head('Goal', fake ? `${esc(shooter.name)} sold you the fake` : gap < R * 1.6 ? 'So close' : 'Right in the corner', true), wide: head('Wide!', 'Let off', true) }[result];
      beep(result === 'goal' ? 'groan' : 'goal');
      setTimeout(() => { if (s === session) out(result); }, 1900);
    }
    requestAnimationFrame(tick);
  }
  fp.focus({ preventScroll: true });
  requestAnimationFrame(tick);
  return new Promise((go) => { out = go; });
}
