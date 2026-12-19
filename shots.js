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
    <div class="abs" id="rival" style="left:100px;top:420px;transform-origin:50% 90%">${rival ? fig(250, rival.num, rivalKit) : ''}</div>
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
const FLIGHT = [0, 0.52, 0.62, 0.74, 0.86, 1, 1.14, 1.25];
const glove = (flip, c) => `<g transform="${flip ? 'translate(200 0) scale(-1 1)' : ''}"><path d="M30 150V92C18 84 10 70 12 60C14 52 24 54 30 64V26C30 16 42 16 43 26V18C44 8 56 8 57 18V24C58 14 70 15 70 26V34C72 26 83 28 83 38V104C83 124 76 132 74 150Z" fill="#fff" stroke="#10223F" stroke-width="5" stroke-linejoin="round"/><path d="M43 28V64M57 26V62M70 36V66" stroke="#10223F" stroke-width="4" stroke-linecap="round"/><path d="M36 78H78V108H36Z" fill="${c}" stroke="#10223F" stroke-width="4"/><path d="M28 140H76V158H28Z" fill="${c}" stroke="#10223F" stroke-width="5"/></g>`;
function saveShot({ shooter, keeper, kit, rivalKit, d, shoot, keep, level, title = 'You’re in goal' }) {
  const s = session, z = clamp(d, 1.3, 8), ground = 330 + 620 / z, size = clamp(560 / z, 92, 400), k = Math.min(d, 7);
  stage.innerHTML = `<div class="fp" id="fp" tabindex="0" aria-label="You are in goal. Move your gloves with the mouse, a finger or the arrow keys" style="cursor:none"><div class="abs" style="inset:0;transform:translateY(-12px)">${ART.stands}${ART.kfield}</div>
    <div class="abs" id="man" style="left:${720 - size / 2}px;top:${ground - size * 0.93}px;transform-origin:50% 92%">${fig(size, shooter.num, rivalKit)}</div>
    <div class="abs" id="shotball" style="left:666px;top:0;width:108px;height:108px">${ballSvg(108)}</div>${ART.frame}
    <svg class="abs" id="gloves" width="260" height="208" viewBox="0 0 200 160" style="left:590px;top:416px;pointer-events:none" aria-hidden="true">${glove(false, kit.c1)}${glove(true, kit.c1)}</svg>
    ${tag('left', esc(shooter.name), 'Shooting', shoot, 'var(--hot)')}${tag('right', esc(keeper.name), 'Keeping', keep, 'var(--cool)')}
    <div id="msg">${head(title, 'Get your gloves to the ball. Watch out for the fake')}</div></div>`;
  fillCrests();
  const $ = (id) => document.getElementById(id), fp = $('fp');
  const fake = Math.random() < ({ Easy: 0.3, Medium: 0.55, Hard: 0.75 }[level] || 0.55), run = 1.9 + Math.random() * 0.8;
  const T = FLIGHT[k] * (1 - (shoot - 88) * 0.005) + ({ Easy: 0.12, Hard: -0.05 }[level] || 0);
  const spread = ((100 - shoot) * 2 + d * 14) * (Math.random() + Math.random() - 1), side = Math.random() < 0.5 ? -1 : 1;
  const wide = Math.random() < 0.04 + d * 0.025 + (90 - shoot) * 0.004;
  const target = wide ? { x: side < 0 ? 30 : 1410, y: 220 + Math.random() * 300 } : { x: clamp(720 + side * (90 + Math.pow(Math.random(), 0.7) * 420) + spread, 190, 1250), y: 210 + Math.random() * 500 };
  const tell = fake ? -side : side, bend = (Math.random() - 0.5) * 120, speed = 330 + keep * 3.7, R = 100 + keep * 0.3;
  let t = 0, want = { x: 720, y: 520 }, pos = { x: 720, y: 520 }, done = false, caught = false, kicked = false, last = performance.now(), out = null;
  fp.onpointermove = fp.onpointerdown = (e) => { const b = fp.getBoundingClientRect(); want = { x: ((e.clientX - b.left) / b.width) * 1440, y: ((e.clientY - b.top) / b.height) * 900 }; };
  fp.onkeydown = (e) => { const v = { ArrowLeft: [-170, 0], ArrowRight: [170, 0], ArrowUp: [0, -130], ArrowDown: [0, 130] }[e.key]; if (v) { e.preventDefault(); want = { x: clamp(want.x + v[0], 160, 1280), y: clamp(want.y + v[1], 170, 780) }; } };
  function tick(now) {
    if (s !== session || !fp.isConnected) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    const gap = Math.hypot(want.x - pos.x, want.y - pos.y), stepPx = Math.min(gap, speed * dt);
    if (gap > 1 && !done) { pos.x = clamp(pos.x + ((want.x - pos.x) / gap) * stepPx, 150, 1290); pos.y = clamp(pos.y + ((want.y - pos.y) / gap) * stepPx, 160, 800); }
    $('gloves').style.transform = `translate(${pos.x - 720}px,${pos.y - 520}px) rotate(${(pos.x - 720) * 0.03}deg)`;
    // Run up: a few steps in, then he leans. A fake leans away from where the ball will go
    const late = clamp((t - run + 0.5) / 0.35, 0, 1), sway = t < run ? Math.sin(t * 5) * 14 * (1 - late) : 0, f = clamp((t - run) / T, 0, 1);
    $('man').style.transform = `translate(${sway + tell * late * size * 0.16}px,${-Math.abs(Math.sin(t * 9)) * 8 * (t < run ? 1 : 0)}px) rotate(${tell * late * 13}deg) scale(${0.86 + 0.14 * clamp(t / run, 0, 1)})`;
    if (t >= run && !kicked) { kicked = true; beep('kick'); }
    const small = clamp(26 / z / 14 + 0.12, 0.14, 0.4), grow = small + (1.25 - small) * Math.pow(f, 1.7), e = Math.pow(f, 1.12), sx = 720 + size * 0.2, sy = ground - 8;
    let bx = sx + (target.x - sx) * e + bend * Math.sin(Math.PI * f), by = sy + (target.y - sy) * e - Math.sin(Math.PI * f) * 40;
    if (caught) { bx = pos.x; by = pos.y - 10; }
    $('shotball').style.transform = `translate(${bx - 720}px,${by - 54}px) scale(${grow}) rotate(${f * 600}deg)`;
    if (f >= 1 && !done) {
      done = true;
      const near = Math.hypot(pos.x - target.x, pos.y - target.y), result = wide ? 'wide' : near < R ? 'saved' : 'goal';
      caught = result === 'saved';
      $('msg').innerHTML = { saved: head('What a save!', fake ? 'You didn’t fall for it' : 'Safe hands', true), goal: head('Goal', fake ? `${esc(shooter.name)} sold you the fake` : 'Nothing you could do', true), wide: head('Wide!', 'Let off', true) }[result];
      if (result === 'goal') $('gloves').style.opacity = 0.75;
      if (result === 'saved') fp.classList.add('cheer');
      beep(result === 'goal' ? 'groan' : 'goal');
      setTimeout(() => { if (s === session) out(result); }, 1900);
    }
    requestAnimationFrame(tick);
  }
  fp.focus({ preventScroll: true });
  requestAnimationFrame(tick);
  return new Promise((go) => { out = go; });
}
